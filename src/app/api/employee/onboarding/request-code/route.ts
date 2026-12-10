
import "server-only";

import { randomUUID } from "node:crypto";

import { createAdminClient } from "@/src/lib/supabase/admin";

import {
  ONBOARDING_AUTH_CONFIG,
  generateVerificationCode,
  hashInvitationToken,
  hashVerificationCode,
  isValidInvitationToken,
} from "@/src/lib/employee/onboarding-auth";

import {
  isAllowedOnboardingOrigin,
  isJsonRequest,
  isValidEmployeeEmail,
} from "@/src/lib/employee/onboarding-request";

import {
  readOnboardingJson,
  OnboardingRequestError,
} from "@/src/lib/employee/onboarding-body";

import { getEmployeeOnboardingFeatures } from "@/src/lib/employee/onboarding-features";

import {
  onboardingSuccess,
  onboardingError,
  onboardingUnexpectedError,
} from "@/src/lib/employee/onboarding-response";

import { sendApplicationMail } from "@/src/lib/email/application-mailer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type IssueCodeResult = {
  success: boolean;
  reason?: string;
  verification_id?: string;
  expires_at?: string;
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const replacements: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return replacements[character] ?? character;
  });
}

export async function POST(request: Request) {
  try {
    /* CHECK FEATURE AVAILABILITY */

    const features = getEmployeeOnboardingFeatures();

    if (!features.invitationAccessEnabled) {
      return onboardingError(
        "Employee onboarding is not currently available.",
        503,
      );
    }

    /* VALIDATE REQUEST ORIGIN */

    if (!isAllowedOnboardingOrigin(request)) {
      return onboardingError(
        "Request origin is not permitted.",
        403,
      );
    }

    /* VALIDATE CONTENT TYPE */

    if (!isJsonRequest(request)) {
      return onboardingError(
        "Unsupported request content type.",
        415,
      );
    }

    /* READ REQUEST BODY */

    const body = await readOnboardingJson(request);

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return onboardingError(
        "Invalid request body.",
        400,
      );
    }

    const payload = body as Record<string, unknown>;

    const allowedFields = new Set([
      "email",
      "token",
    ]);

    if (
      Object.keys(payload).some(
        (key) => !allowedFields.has(key),
      )
    ) {
      return onboardingError(
        "Unsupported request information.",
        400,
      );
    }

    /* VALIDATE EMPLOYEE EMAIL */

    const email =
      typeof payload.email === "string"
        ? payload.email.trim().toLowerCase()
        : "";

    if (!isValidEmployeeEmail(email)) {
      return onboardingError(
        "Please enter a valid employee email address.",
        400,
      );
    }

    /* VALIDATE INVITATION TOKEN */

    const token = payload.token;

    if (!isValidInvitationToken(token)) {
      return onboardingError(
        "The employee invitation link is invalid or incomplete.",
        400,
      );
    }

    const admin = createAdminClient();

    /* FIND INVITATION USING ITS HASH */

    const {
      data: onboarding,
      error: onboardingLookupError,
    } = await admin
      .from("staff_onboarding")
      .select(
        "id, applicant_id, onboarding_status, invitation_token_hash, invitation_expires_at, submitted_at, invitation_used_at",
      )
      .eq(
        "invitation_token_hash",
        hashInvitationToken(token),
      )
      .maybeSingle();

    if (onboardingLookupError) {
      console.error(
        "[EMPLOYEE ONBOARDING] Invitation lookup failed.",
        onboardingLookupError,
      );

      return onboardingUnexpectedError();
    }

    if (!onboarding) {
      return onboardingError(
        "This invitation is invalid or has expired.",
        410,
      );
    }

    /* FIND THE ASSOCIATED APPLICANT */

    const {
      data: applicant,
      error: applicantError,
    } = await admin
      .from("staff_applicants")
      .select("id, email, first_name, last_name")
      .eq("id", onboarding.applicant_id)
      .maybeSingle();

    if (applicantError) {
      console.error(
        "[EMPLOYEE ONBOARDING] Applicant lookup failed.",
        applicantError,
      );

      return onboardingUnexpectedError();
    }

    /* CONFIRM REGISTERED EMAIL MATCHES */

    const registeredEmail =
      applicant?.email?.trim().toLowerCase();

    if (!applicant || registeredEmail !== email) {
      return onboardingError(
        "The email address does not match this invitation.",
        403,
      );
    }

    const firstName =
      applicant.first_name?.trim() || "there";

    /* CHECK CURRENT INVITATION ELIGIBILITY */

    const {
      data: eligibility,
      error: eligibilityError,
    } = await admin.rpc(
      "staff_onboarding_is_eligible",
      {
        p_onboarding_id: onboarding.id,
      },
    );

    if (eligibilityError) {
      console.error(
        "[EMPLOYEE ONBOARDING] Eligibility check failed.",
        eligibilityError,
      );

      return onboardingUnexpectedError();
    }

    const invitationIsEligible =
      eligibility === true &&
      typeof onboarding.invitation_expires_at === "string" &&
      Date.parse(onboarding.invitation_expires_at) > Date.now() &&
      !onboarding.submitted_at &&
      !onboarding.invitation_used_at &&
      (
        onboarding.onboarding_status === "invitation_sent" ||
        onboarding.onboarding_status === "in_progress"
      );

    if (!invitationIsEligible) {
      return onboardingError(
        "This invitation is no longer available.",
        410,
      );
    }

    /* GENERATE SIX-DIGIT VERIFICATION CODE */

    const verificationId = randomUUID();

    const code = generateVerificationCode();

    const codeHash = hashVerificationCode(
      onboarding.id,
      verificationId,
      code,
    );

    /* ISSUE CODE THROUGH DATABASE FUNCTION */

    const {
      data: issueData,
      error: issueError,
    } = await admin.rpc(
      "staff_onboarding_issue_code",
      {
        p_onboarding_id: onboarding.id,
        p_verification_id: verificationId,
        p_code_hash: codeHash,
      },
    );

    if (issueError) {
      console.error(
        "[EMPLOYEE ONBOARDING] Verification issuance failed.",
        issueError,
      );

      return onboardingUnexpectedError();
    }

    const issueResult =
      issueData as IssueCodeResult | null;

    if (!issueResult?.success) {
      switch (issueResult?.reason) {
        case "resend_too_soon":
          return onboardingError(
            `Please wait ${ONBOARDING_AUTH_CONFIG.resendIntervalSeconds} seconds before requesting another code.`,
            429,
          );

        case "rate_limit_exceeded":
          return onboardingError(
            "You have reached the maximum number of verification requests. Please try again later.",
            429,
          );

        case "not_eligible":
          return onboardingError(
            "This invitation is no longer available.",
            410,
          );

        default:
          return onboardingError(
            "Unable to issue a verification code.",
            400,
          );
      }
    }

    /* PREPARE VERIFICATION EMAIL */

    const subject =
      "Tevuah Reserve — Employee Email Verification";

    const text = [
      `Hello ${firstName},`,
      "",
      "Your employee onboarding verification code is:",
      "",
      code,
      "",
      "This code expires in 10 minutes or when your invitation expires, whichever comes first.",
      "",
      "If you did not request this code, you can ignore this email.",
      "",
      "Tevuah Reserve Human Resources",
    ].join("\n");

    const html = `
      <div style="font-family:Arial,Helvetica,sans-serif;color:#34463e;line-height:1.7;">
        <h2 style="color:#153c30;">Employee Email Verification</h2>

        <p>Hello ${escapeHtml(firstName)},</p>

        <p>Your employee onboarding verification code is:</p>

        <div style="margin:24px 0;padding:18px;background:#f4f2eb;text-align:center;border:1px solid #b49a61;">
          <strong style="font-size:30px;letter-spacing:8px;color:#153c30;">
            ${escapeHtml(code)}
          </strong>
        </div>

        <p>This code expires in 10 minutes or when your invitation expires, whichever comes first.</p>

        <p>If you did not request this code, you can ignore this email.</p>

        <p>
          Tevuah Reserve<br />
          Human Resources
        </p>
      </div>
    `;

    /* SEND VERIFICATION EMAIL */

    const delivery = await sendApplicationMail({
      to: email,
      subject,
      text,
      html,
    });

    /* INVALIDATE CODE IF EMAIL DELIVERY FAILS */

    if (!delivery.sent) {
      const invalidatedAt = new Date().toISOString();

      const {
        error: invalidateError,
      } = await admin
        .from("staff_onboarding_verifications")
        .update({
          invalidated_at: invalidatedAt,
          updated_at: invalidatedAt,
        })
        .eq("id", verificationId)
        .eq("onboarding_id", onboarding.id)
        .is("consumed_at", null);

      if (invalidateError) {
        console.error(
          "[EMPLOYEE ONBOARDING] Failed to invalidate undelivered code.",
          invalidateError,
        );
      }

      return onboardingError(
        "We could not send your verification email. Please try again later.",
        502,
      );
    }

    /* RETURN SUCCESS */

    return onboardingSuccess(
      "A verification code has been sent to your registered employee email address.",
      {
        verificationId,
        expiresAt: issueResult.expires_at,
      },
    );
  } catch (error) {
    if (error instanceof OnboardingRequestError) {
      return onboardingError(
        error.message,
        error.status,
      );
    }

    console.error(
      "[EMPLOYEE ONBOARDING] Verification request failed.",
      error,
    );

    return onboardingUnexpectedError();
  }
}
