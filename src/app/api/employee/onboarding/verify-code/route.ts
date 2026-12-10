
import "server-only";

import { cookies } from "next/headers";

import { createAdminClient } from "@/src/lib/supabase/admin";

import {
  ONBOARDING_AUTH_CONFIG,
  generateSessionToken,
  getSessionCookieOptions,
  hashInvitationToken,
  hashSessionToken,
  hashVerificationCode,
  isValidInvitationToken,
  isValidVerificationCode,
} from "@/src/lib/employee/onboarding-auth";

import {
  getEmployeeOnboardingFeatures,
} from "@/src/lib/employee/onboarding-features";

import {
  isAllowedOnboardingOrigin,
  isJsonRequest,
  isValidEmployeeEmail,
} from "@/src/lib/employee/onboarding-request";

import {
  readOnboardingJson,
  OnboardingRequestError,
} from "@/src/lib/employee/onboarding-body";

import {
  onboardingSuccess,
  onboardingError,
  onboardingUnauthorized,
  onboardingUnexpectedError,
} from "@/src/lib/employee/onboarding-response";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/* =====================================================
   DATABASE RESULT TYPES
===================================================== */

type OnboardingRecord = {
  id: string;
  applicant_id: string;
  onboarding_status: string;
  invitation_expires_at: string | null;
  submitted_at: string | null;
  invitation_used_at: string | null;
  invitation_token_hash: string | null;
};

type ApplicantRecord = {
  id: string;
  email: string | null;
};

type VerificationResult =
  | {
      success: true;
      session_id: string;
      expires_at: string;
    }
  | {
      success: false;
      reason: string;
    };

/* =====================================================
   VALIDATION HELPERS
===================================================== */

function isValidUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function parseVerificationResult(
  value: unknown,
): VerificationResult | null {
  if (!isRecord(value)) {
    return null;
  }

  if (value.success === false) {
    if (typeof value.reason !== "string") {
      return null;
    }

    return {
      success: false,
      reason: value.reason,
    };
  }

  if (
    value.success === true &&
    typeof value.session_id === "string" &&
    typeof value.expires_at === "string"
  ) {
    return {
      success: true,
      session_id: value.session_id,
      expires_at: value.expires_at,
    };
  }

  return null;
}

/* =====================================================
   POST — VERIFY EMPLOYEE ONBOARDING CODE
===================================================== */

export async function POST(request: Request) {
  try {
    /* =================================================
       FEATURE AVAILABILITY
    ================================================= */

    const features = getEmployeeOnboardingFeatures();

    if (!features.invitationAccessEnabled) {
      return onboardingError(
        "Employee onboarding is not currently available.",
        503,
      );
    }

    /* =================================================
       REQUEST VALIDATION
    ================================================= */

    if (!isAllowedOnboardingOrigin(request)) {
      return onboardingError(
        "Request origin is not permitted.",
        403,
      );
    }

    if (!isJsonRequest(request)) {
      return onboardingError(
        "Unsupported request content type.",
        415,
      );
    }

    /* =================================================
       READ REQUEST BODY
    ================================================= */

    const body = await readOnboardingJson(request);

    if (!isRecord(body)) {
      return onboardingError(
        "Invalid verification request.",
        400,
      );
    }

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const token = body.token;
    const verificationId = body.verificationId;
    const code = body.code;

    if (
      !isValidEmployeeEmail(email) ||
      !isValidInvitationToken(token) ||
      !isValidUuid(verificationId) ||
      !isValidVerificationCode(code)
    ) {
      return onboardingError(
        "Please provide valid verification information.",
        400,
      );
    }

    /* =================================================
       INITIALIZE ADMIN CLIENT
    ================================================= */

    const supabase = createAdminClient();

    const invitationTokenHash =
      hashInvitationToken(token);

    /* =================================================
       FIND THE INVITATION
    ================================================= */

    const {
      data: onboardingData,
      error: onboardingErrorResult,
    } = await supabase
      .from("staff_onboarding")
      .select(
        "id, applicant_id, onboarding_status, invitation_expires_at, submitted_at, invitation_used_at, invitation_token_hash",
      )
      .eq("invitation_token_hash", invitationTokenHash)
      .maybeSingle();

    if (onboardingErrorResult) {
      console.error(
        "[EMPLOYEE ONBOARDING] Invitation lookup failed.",
        {
          code: onboardingErrorResult.code,
        },
      );

      return onboardingUnexpectedError();
    }

    /*
     * The selected columns are verified against the
     * staff_onboarding database schema.
     *
     * The local type prevents GenericStringError from
     * propagating into the rest of this route.
     */

    const onboarding =
      onboardingData as unknown as OnboardingRecord | null;

    if (!onboarding) {
      return onboardingUnauthorized();
    }

    /* =================================================
       VERIFY REGISTERED EMAIL
    ================================================= */

    const {
      data: applicantData,
      error: applicantError,
    } = await supabase
      .from("staff_applicants")
      .select("id, email")
      .eq("id", onboarding.applicant_id)
      .maybeSingle();

    if (applicantError) {
      console.error(
        "[EMPLOYEE ONBOARDING] Applicant lookup failed.",
        {
          code: applicantError.code,
        },
      );

      return onboardingUnexpectedError();
    }

    const applicant =
      applicantData as unknown as ApplicantRecord | null;

    if (
      !applicant ||
      typeof applicant.email !== "string" ||
      applicant.email.trim().toLowerCase() !== email
    ) {
      return onboardingUnauthorized();
    }

    /* =================================================
       CONFIRM INVITATION ELIGIBILITY
    ================================================= */

    const {
      data: eligibility,
      error: eligibilityError,
    } = await supabase.rpc(
      "staff_onboarding_is_eligible",
      {
        p_onboarding_id: onboarding.id,
      },
    );

    if (eligibilityError) {
      console.error(
        "[EMPLOYEE ONBOARDING] Eligibility verification failed.",
        {
          code: eligibilityError.code,
        },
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
      return onboardingUnauthorized();
    }

    /* =================================================
       GENERATE TEMPORARY SESSION TOKEN
    ================================================= */

    const sessionToken = generateSessionToken();

    const sessionTokenHash =
      hashSessionToken(sessionToken);

    const candidateCodeHash =
      hashVerificationCode(
        onboarding.id,
        verificationId,
        code,
      );

    /* =================================================
       VERIFY OTP THROUGH DATABASE RPC
    ================================================= */

    const {
      data: verificationData,
      error: verificationError,
    } = await supabase.rpc(
      "staff_onboarding_verify_code",
      {
        p_onboarding_id: onboarding.id,
        p_verification_id: verificationId,
        p_candidate_hash: candidateCodeHash,
        p_session_token_hash: sessionTokenHash,
      },
    );

    if (verificationError) {
      console.error(
        "[EMPLOYEE ONBOARDING] OTP verification RPC failed.",
        {
          code: verificationError.code,
        },
      );

      return onboardingUnexpectedError();
    }

    /* =================================================
       VALIDATE DATABASE RESPONSE
    ================================================= */

    const result = parseVerificationResult(
      verificationData,
    );

    if (!result) {
      console.error(
        "[EMPLOYEE ONBOARDING] Invalid OTP verification response.",
      );

      return onboardingUnexpectedError();
    }

    /* =================================================
       HANDLE DATABASE REJECTION
    ================================================= */

    if (result.success === false) {
      switch (result.reason) {
        case "invalid_verification":
          return onboardingError(
            "The verification code is incorrect, expired, or has already been used.",
            400,
          );

        case "not_eligible":
          return onboardingUnauthorized();

        case "invalid_request":
          return onboardingError(
            "Invalid verification request.",
            400,
          );

        default:
          return onboardingError(
            "Your verification could not be completed.",
            400,
          );
      }
    }

    /* =================================================
       VALIDATE SUCCESSFUL SESSION RESPONSE
    ================================================= */

    if (
      !isValidUuid(result.session_id) ||
      !Number.isFinite(Date.parse(result.expires_at)) ||
      Date.parse(result.expires_at) <= Date.now()
    ) {
      console.error(
        "[EMPLOYEE ONBOARDING] Invalid session response.",
      );

      return onboardingUnexpectedError();
    }

    /* =================================================
       ESTABLISH TEMPORARY HTTP-ONLY SESSION COOKIE
    ================================================= */

    const cookieStore = await cookies();

    cookieStore.set(
      ONBOARDING_AUTH_CONFIG.cookieName,
      sessionToken,
      getSessionCookieOptions(),
    );

    /* =================================================
       RETURN SUCCESS
    ================================================= */

    return onboardingSuccess(
      "Your verification was successful.",
      {
        verified: true,
        expiresAt: result.expires_at,
      },
    );

  } catch (error) {
    /* =================================================
       REQUEST VALIDATION ERRORS
    ================================================= */

    if (error instanceof OnboardingRequestError) {
      return onboardingError(
        error.message,
        error.status,
      );
    }

    /* =================================================
       UNEXPECTED ERRORS
    ================================================= */

    console.error(
      "[EMPLOYEE ONBOARDING] OTP verification failed.",
      error,
    );

    return onboardingUnexpectedError();
  }
}
