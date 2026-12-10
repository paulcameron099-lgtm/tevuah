import "server-only";

import {
  ONBOARDING_AUTH_CONFIG,
} from "@/src/lib/employee/onboarding-auth";

/* ----------------------------------------
   CONFIGURATION
---------------------------------------- */

export const PAYROLL_PREFERENCES = [
  "direct_deposit",
  "check",
  "other",
] as const;

export const INVITATION_VALIDITY_MINUTES =
  ONBOARDING_AUTH_CONFIG.invitationValidityMinutes;

/* ----------------------------------------
   TYPES
---------------------------------------- */

export type PayrollPreference =
  (typeof PAYROLL_PREFERENCES)[number];

export type OnboardingStatus =
  | "not_started"
  | "invitation_sent"
  | "in_progress"
  | "submitted"
  | "completed";

export type IdentityVerificationStatus =
  | "pending"
  | "submitted"
  | "verified"
  | "failed";

export type NotificationStatus =
  | "pending"
  | "sending"
  | "sent"
  | "failed";

export type StaffOnboarding = {
  id: string;
  applicant_id: string;

  invitation_token_hash: string | null;
  invitation_expires_at: string | null;
  invitation_sent_at: string | null;
  invitation_used_at: string | null;
  employee_telephone: string | null;
  employee_country: string | null;
   photograph_storage_path: string | null;
  photograph_status:
    | "pending"
    | "submitted"
    | "approved"
    | "rejected"
    | null;

  payroll_preference: PayrollPreference | null;
  payroll_setup_reference: string | null;

  identity_verification_reference: string | null;
  identity_verification_status: IdentityVerificationStatus;

  // photograph_storage_path: string | null;

  onboarding_status: OnboardingStatus;
  submitted_at: string | null;

  notification_status: NotificationStatus;
  notification_sent_at: string | null;
  notification_message_id: string | null;

  created_at: string;
  updated_at: string;
};

export type OnboardingApplicant = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  position_title: string;
  offer_accepted_at: string | null;
  recruitment_status?: string;
};

export type OnboardingSubmission = {
  payrollPreference: PayrollPreference;
  confirmed: boolean;
};

/* ----------------------------------------
   STATUS LABELS
---------------------------------------- */

export const ONBOARDING_STATUS_LABELS: Record<
  OnboardingStatus,
  string
> = {
  not_started: "Not Started",
  invitation_sent: "Onboarding Link Sent",
  in_progress: "In Progress",
  submitted: "Submitted",
  completed: "Completed",
};

export const PAYROLL_LABELS: Record<
  PayrollPreference,
  string
> = {
  direct_deposit: "Direct Deposit",
  check: "Check",
  other: "Other",
};

export const IDENTITY_STATUS_LABELS: Record<
  IdentityVerificationStatus,
  string
> = {
  pending: "Pending Verification",
  submitted: "Submitted for Verification",
  verified: "Verified",
  failed: "Verification Failed",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* ----------------------------------------
   GENERAL UTILITIES
---------------------------------------- */

export function isValidUuid(
  value: unknown,
): value is string {
  return (
    typeof value === "string" &&
    UUID_REGEX.test(value)
  );
}

export function normalizeEmail(
  value: string,
): string {
  return value.trim().toLowerCase();
}

export function getApplicantFullName(
  applicant: OnboardingApplicant,
): string {
  return [
    applicant.first_name.trim(),
    applicant.last_name.trim(),
  ]
    .filter(Boolean)
    .join(" ");
}

export function isPayrollPreference(
  value: unknown,
): value is PayrollPreference {
  return (
    typeof value === "string" &&
    PAYROLL_PREFERENCES.includes(
      value as PayrollPreference,
    )
  );
}

/* ----------------------------------------
   EMPLOYMENT VALIDATION
---------------------------------------- */

export function hasAcceptedEmploymentOffer(
  applicant: OnboardingApplicant,
): boolean {
  if (!applicant.offer_accepted_at) {
    return false;
  }

  if (
    applicant.recruitment_status === "not_selected"
  ) {
    return false;
  }

  const acceptedAt = Date.parse(
    applicant.offer_accepted_at,
  );

  return (
    Number.isFinite(acceptedAt) &&
    acceptedAt <= Date.now()
  );
}

/* ----------------------------------------
   ONBOARDING LINK VALIDITY

   Maximum validity: 60 minutes.
---------------------------------------- */

export function getInvitationExpiry(
  minutes = INVITATION_VALIDITY_MINUTES,
): string {
  if (
    !Number.isInteger(minutes) ||
    minutes < 1 ||
    minutes > INVITATION_VALIDITY_MINUTES
  ) {
    throw new Error(
      "Invalid onboarding link validity period.",
    );
  }

  return new Date(
    Date.now() +
      minutes * 60 * 1000,
  ).toISOString();
}

export function isInvitationExpired(
  expiresAt: string | null,
): boolean {
  if (!expiresAt) {
    return true;
  }

  const expiry = Date.parse(expiresAt);

  return (
    !Number.isFinite(expiry) ||
    expiry <= Date.now()
  );
}

/* ----------------------------------------
   SUBMISSION STATE
---------------------------------------- */

export function isOnboardingSubmitted(
  onboarding: StaffOnboarding,
): boolean {
  return (
    onboarding.onboarding_status === "submitted" ||
    onboarding.onboarding_status === "completed" ||
    Boolean(onboarding.submitted_at) ||
    Boolean(onboarding.invitation_used_at)
  );
}

/* ----------------------------------------
   ONBOARDING ELIGIBILITY
---------------------------------------- */

export function canStartOnboarding(
  applicant: OnboardingApplicant,
  onboarding: StaffOnboarding,
): boolean {
  if (
    applicant.id !== onboarding.applicant_id
  ) {
    return false;
  }

  if (
    !hasAcceptedEmploymentOffer(applicant)
  ) {
    return false;
  }

  if (
    isOnboardingSubmitted(onboarding)
  ) {
    return false;
  }

  if (
    isInvitationExpired(
      onboarding.invitation_expires_at,
    )
  ) {
    return false;
  }

  if (!onboarding.invitation_sent_at) {
    return false;
  }

  return (
    onboarding.onboarding_status ===
      "invitation_sent" ||
    onboarding.onboarding_status ===
      "in_progress"
  );
}

/* ----------------------------------------
   ONBOARDING PAGE URL
---------------------------------------- */

export function getOnboardingUrl(): string {
  const configuredUrl =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL;

  if (!configuredUrl) {
    throw new Error(
      "Application URL has not been configured.",
    );
  }

  const url = new URL(
    "/employee/onboarding",
    configuredUrl,
  );

  if (
    url.protocol !== "http:" &&
    url.protocol !== "https:"
  ) {
    throw new Error(
      "Invalid application URL protocol.",
    );
  }

  if (
    process.env.NODE_ENV === "production" &&
    url.protocol !== "https:"
  ) {
    throw new Error(
      "Employee onboarding requires HTTPS in production.",
    );
  }

  return url.toString();
}

/* ----------------------------------------
   SUBMISSION VALIDATION
---------------------------------------- */

export function validateOnboardingSubmission(
  input: unknown,
): OnboardingSubmission {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input)
  ) {
    throw new Error(
      "Invalid onboarding submission.",
    );
  }

  const data = input as Record<
    string,
    unknown
  >;

  if (
    !isPayrollPreference(
      data.payrollPreference,
    )
  ) {
    throw new Error(
      "Please select a valid payroll preference.",
    );
  }

  if (data.confirmed !== true) {
    throw new Error(
      "Please confirm that the information provided is accurate.",
    );
  }

  return {
    payrollPreference:
      data.payrollPreference,
    confirmed: true,
  };
}