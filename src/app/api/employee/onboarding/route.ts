import "server-only";

import { cookies } from "next/headers";

import { createAdminClient } from "@/src/lib/supabase/admin";

import {
  authorizeEmployeeOnboarding,
} from "@/src/lib/employee/onboarding-authorization";

import {
  ONBOARDING_AUTH_CONFIG,
  getExpiredSessionCookieOptions,
} from "@/src/lib/employee/onboarding-auth";

import {
  getEmployeeOnboardingFeatures,
} from "@/src/lib/employee/onboarding-features";

import {
  isAllowedOnboardingOrigin,
  isJsonRequest,
} from "@/src/lib/employee/onboarding-request";

import {
  readOnboardingJson,
  OnboardingRequestError,
} from "@/src/lib/employee/onboarding-body";

import {
  validateEmployeeOnboardingSubmission,
  OnboardingValidationError,
} from "@/src/lib/employee/onboarding-validation";

import {
  onboardingSuccess,
  onboardingError,
  onboardingUnauthorized,
  onboardingUnexpectedError,
} from "@/src/lib/employee/onboarding-response";

import {
  sendApplicationMail,
  getComplianceRecipient,
} from "@/src/lib/email/application-mailer";

import {
  buildEmployeeOnboardingEmail,
} from "@/src/lib/email/employee-onboarding-email";

import {
  buildEmployeeOnboardingConfirmationEmail,
} from "@/src/lib/email/employee-onboarding-confirmation-email";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/* =====================================================
   DATABASE SUBMISSION RESULT
===================================================== */

type SubmissionResult =
  | {
      success: true;
      reference: string;
      submitted_at: string;
    }
  | {
      success: false;
      reason: string;
    };

/* =====================================================
   GET — RETRIEVE AUTHORIZED ONBOARDING INFORMATION
===================================================== */

export async function GET() {
  try {
    const features =
      getEmployeeOnboardingFeatures();

    if (!features.invitationAccessEnabled) {
      return onboardingError(
        "Employee onboarding is not currently available.",
        503,
      );
    }

    const authorization =
      await authorizeEmployeeOnboarding();

    if (!authorization) {
      return onboardingUnauthorized();
    }

    const { record } = authorization;

    const { applicant, onboarding } = record;

    return onboardingSuccess(
      "Employee onboarding information retrieved.",
      {
       employee: {
        firstName: applicant.first_name,
        lastName: applicant.last_name,
        email: applicant.email,
        positionTitle: applicant.position_title,
        telephone: onboarding.employee_telephone ?? "",
        country: onboarding.employee_country ?? "",
      },

            onboarding: {
      status: onboarding.onboarding_status,

      payrollPreference:
        onboarding.payroll_preference,

      identityVerificationStatus:
        onboarding.identity_verification_status,

      photographStatus:
        onboarding.photograph_status ?? "pending",
    },

        features,
      },
    );
  } catch {
    console.error(
      "[EMPLOYEE ONBOARDING] Information retrieval failed.",
    );

    return onboardingUnexpectedError();
  }
}

/* =====================================================
   POST — SUBMIT EMPLOYEE ONBOARDING INFORMATION
===================================================== */

export async function POST(request: Request) {
  try {
    /* =================================================
       FEATURE AVAILABILITY
    ================================================= */

    const features =
      getEmployeeOnboardingFeatures();

    if (
      !features.invitationAccessEnabled ||
      !features.submissionEnabled
    ) {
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
       TEMPORARY ONBOARDING AUTHORIZATION
    ================================================= */

    const authorization =
      await authorizeEmployeeOnboarding();

    if (!authorization) {
      return onboardingUnauthorized();
    }

    const { session, record } = authorization;

    const { applicant, onboarding } = record;

    /* =================================================
       VALIDATE SUBMISSION
    ================================================= */

    const body =
      await readOnboardingJson(request);

    const submission =
      validateEmployeeOnboardingSubmission(body);

    const supabase = createAdminClient();

    /* =================================================
       ATOMIC DATABASE SUBMISSION
    ================================================= */

    const {
      data: submissionData,
      error: submissionError,
    } = await supabase.rpc(
      "staff_onboarding_submit",
      {
        p_onboarding_id: onboarding.id,

        p_session_id: session.id,

        p_payroll_preference:
          submission.payrollPreference,

        p_emergency_contact_name:
          submission.emergencyContact.fullName,

        p_emergency_contact_relationship:
          submission.emergencyContact.relationship,

        p_emergency_contact_phone:
          submission.emergencyContact.phone,

        p_emergency_contact_alternative_phone:
          submission.emergencyContact.alternativePhone,

              p_emergency_contact_email:
        submission.emergencyContact.email,

      p_employee_telephone:
        submission.employeeTelephone,

      p_employee_country:
        submission.employeeCountry,

      p_confirmed:
        submission.confirmed,

        p_privacy_acknowledged:
          submission.privacyAcknowledged,
      },
    );

    if (submissionError) {
      console.error(
        "[EMPLOYEE ONBOARDING] Atomic submission failed.",
        {
          code: submissionError.code,
        },
      );

      return onboardingUnexpectedError();
    }

    if (
      !submissionData ||
      typeof submissionData !== "object" ||
      typeof submissionData.success !== "boolean"
    ) {
      console.error(
        "[EMPLOYEE ONBOARDING] Invalid database response.",
      );

      return onboardingUnexpectedError();
    }

    const result =
      submissionData as SubmissionResult;

    /* =================================================
       HANDLE DATABASE REJECTION
    ================================================= */

    if (result.success === false) {
      switch (result.reason) {
        case "already_submitted":
          return onboardingError(
            "Your onboarding information has already been submitted.",
            409,
          );

        case "invalid_session":
        case "not_eligible":
          return onboardingUnauthorized();

        case "invalid_payroll_preference":
          return onboardingError(
            "Please select a valid payroll preference.",
            400,
          );

        case "invalid_emergency_contact":
          return onboardingError(
            "Please complete the required emergency contact information.",
            400,
          );

        case "declarations_required":
          return onboardingError(
            "Please complete the employee declarations.",
            400,
          );
          case "invalid_employee_telephone":
            return onboardingError(
              "Please provide a valid telephone number.",
              400,
            );

          case "invalid_employee_country":
            return onboardingError(
              "Please provide your country.",
              400,
            );

        default:
          return onboardingError(
            "Your onboarding submission could not be accepted.",
            409,
          );
      }
    }

    /* =================================================
       SUCCESSFUL DATABASE SUBMISSION
    ================================================= */

    const submittedAt = result.submitted_at;

    const onboardingReference = result.reference;

    /*
      At this point, the database function has:

      1. Validated onboarding eligibility.
      2. Validated the temporary session.
      3. Saved the onboarding information.
      4. Marked the invitation as used.
      5. Revoked temporary onboarding sessions.

      Email failures must not invalidate this submission.
    */

    /* =================================================
       CLEAR TEMPORARY ONBOARDING COOKIE
    ================================================= */

    try {
      const cookieStore = await cookies();

      cookieStore.set(
        ONBOARDING_AUTH_CONFIG.cookieName,
        "",
        getExpiredSessionCookieOptions(),
      );
    } catch {
      console.error(
        "[EMPLOYEE ONBOARDING] Cookie cleanup failed.",
      );
    }

    /* =================================================
       EMAIL DELIVERY STATE
    ================================================= */

    let companySent = false;

    let employeeSent = false;

    let companyMessageId: string | null = null;

    /* =================================================
       SEND COMPANY NOTIFICATION
    ================================================= */

    async function sendCompanyNotification() {
      try {
        const companyRecipient =
          getComplianceRecipient();

        if (!companyRecipient) {
          console.error(
            "[EMPLOYEE ONBOARDING] Company recipient is not configured.",
          );

          return;
        }

        const companyEmail =
          buildEmployeeOnboardingEmail({
            firstName: applicant.first_name,

            lastName: applicant.last_name,

            email: applicant.email,

            positionTitle: applicant.position_title,

            payrollPreference:
              submission.payrollPreference,

            submittedAt,

            onboardingReference,

            applicantId: applicant.id,
          });

        const mailResult =
          await sendApplicationMail({
            to: companyRecipient,

            subject: companyEmail.subject,

            text: companyEmail.text,

            html: companyEmail.html,
          });

        companySent =
          mailResult.sent === true;

        companyMessageId =
          companySent
            ? mailResult.messageId ?? null
            : null;

        if (!companySent) {
          console.error(
            "[EMPLOYEE ONBOARDING] Company notification delivery failed.",
          );
        }
      } catch {
        console.error(
          "[EMPLOYEE ONBOARDING] Company notification failed.",
        );
      }
    }

    /* =================================================
       SEND EMPLOYEE CONFIRMATION
    ================================================= */

    async function sendEmployeeConfirmation() {
      try {
        const employeeEmail =
          buildEmployeeOnboardingConfirmationEmail({
            firstName: applicant.first_name,

            lastName: applicant.last_name,

            positionTitle: applicant.position_title,

            submittedAt,

            onboardingReference,
          });

        const mailResult =
          await sendApplicationMail({
            to: applicant.email,

            subject: employeeEmail.subject,

            text: employeeEmail.text,

            html: employeeEmail.html,
          });

        employeeSent =
          mailResult.sent === true;

        if (!employeeSent) {
          console.error(
            "[EMPLOYEE ONBOARDING] Employee confirmation delivery failed.",
          );
        }
      } catch {
        console.error(
          "[EMPLOYEE ONBOARDING] Employee confirmation failed.",
        );
      }
    }

    /* =================================================
       RECORD NOTIFICATION IN PROGRESS
    ================================================= */

    try {
      const { error: sendingStatusError } =
        await supabase
          .from("staff_onboarding")
          .update({
            notification_status: "sending",

            updated_at:
              new Date().toISOString(),
          })
          .eq("id", onboardingReference)
          .eq("notification_status", "pending");

      if (sendingStatusError) {
        console.error(
          "[EMPLOYEE ONBOARDING] Unable to record notification progress.",
        );
      }
    } catch {
      console.error(
        "[EMPLOYEE ONBOARDING] Notification progress update failed.",
      );
    }

    /* =================================================
       SEND BOTH EMAILS INDEPENDENTLY
    ================================================= */

    await Promise.allSettled([
      sendCompanyNotification(),
      sendEmployeeConfirmation(),
    ]);

    /* =================================================
       RECORD COMPANY NOTIFICATION RESULT
    ================================================= */

    try {
      const notificationUpdatedAt =
        new Date().toISOString();

      const { error: notificationError } =
        await supabase
          .from("staff_onboarding")
          .update({
            notification_status:
              companySent ? "sent" : "failed",

            notification_sent_at:
              companySent
                ? notificationUpdatedAt
                : null,

            notification_message_id:
              companySent
                ? companyMessageId
                : null,

            updated_at:
              notificationUpdatedAt,
          })
          .eq("id", onboardingReference);

      if (notificationError) {
        console.error(
          "[EMPLOYEE ONBOARDING] Notification status update failed.",
        );
      }
    } catch {
      console.error(
        "[EMPLOYEE ONBOARDING] Unable to record notification result.",
      );
    }

    /* =================================================
       RETURN SUCCESSFUL SUBMISSION RESPONSE
    ================================================= */

    return onboardingSuccess(
      "Your onboarding information has been received successfully.",
      {
        reference: onboardingReference,

        submittedAt,

        confirmationEmailSent:
          employeeSent,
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
       ONBOARDING VALIDATION ERRORS
    ================================================= */

    if (error instanceof OnboardingValidationError) {
      return onboardingError(
        error.message,
        400,
      );
    }

    /* =================================================
       UNEXPECTED ERRORS
    ================================================= */

    console.error(
      "[EMPLOYEE ONBOARDING] Unexpected submission error.",
    );

    return onboardingUnexpectedError();
  }
}