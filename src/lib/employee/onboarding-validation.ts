import "server-only";

import type {
  PayrollPreference,
} from "@/src/lib/employee/onboarding";

export class OnboardingValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OnboardingValidationError";
  }
}

export type ValidatedEmergencyContact = {
  fullName: string;
  relationship: string;
  phone: string;
  alternativePhone: string | null;
  email: string | null;
};

export type ValidatedOnboardingSubmission = {
   employeeTelephone: string;
  employeeCountry: string;
  payrollPreference: PayrollPreference;
  emergencyContact: ValidatedEmergencyContact;
  confirmed: true;
  privacyAcknowledged: true;
};

const PAYROLL_PREFERENCES = [
  "direct_deposit",
  "check",
  "other",
] as const;

const EMERGENCY_RELATIONSHIPS = [
  "spouse",
  "partner",
  "parent",
  "sibling",
  "child",
  "relative",
  "friend",
  "guardian",
  "other",
] as const;

/* =====================================================
   OBJECT VALIDATION
===================================================== */

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function validateAllowedFields(
  value: Record<string, unknown>,
  allowedFields: readonly string[],
) {
  const allowed = new Set(allowedFields);

  if (
    Object.keys(value).some(
      (key) => !allowed.has(key),
    )
  ) {
    throw new OnboardingValidationError(
      "Unsupported onboarding information was provided.",
    );
  }
}

/* =====================================================
   TEXT VALIDATION
===================================================== */

function requiredText(
  value: unknown,
  label: string,
  maxLength: number,
): string {
  if (typeof value !== "string") {
    throw new OnboardingValidationError(
      `${label} is required.`,
    );
  }

  const normalized = value.trim();

  if (!normalized) {
    throw new OnboardingValidationError(
      `${label} is required.`,
    );
  }

  if (normalized.length > maxLength) {
    throw new OnboardingValidationError(
      `${label} must not exceed ${maxLength} characters.`,
    );
  }

  return normalized;
}

function optionalText(
  value: unknown,
  label: string,
  maxLength: number,
): string | null {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== "string") {
    throw new OnboardingValidationError(
      `${label} is invalid.`,
    );
  }

  const normalized = value.trim();

  if (!normalized) {
    return null;
  }

  if (normalized.length > maxLength) {
    throw new OnboardingValidationError(
      `${label} must not exceed ${maxLength} characters.`,
    );
  }

  return normalized;
}

/* =====================================================
   TELEPHONE VALIDATION
===================================================== */

function validatePhone(
  value: string,
  label: string,
): string {
  if (!/^\+?[\d\s().-]+$/.test(value)) {
    throw new OnboardingValidationError(
      `${label} is invalid.`,
    );
  }

  const digits = value.replace(/\D/g, "");

  if (digits.length < 7 || digits.length > 15) {
    throw new OnboardingValidationError(
      `${label} must contain between 7 and 15 digits.`,
    );
  }

  return value;
}

/* =====================================================
   EMAIL VALIDATION
===================================================== */

function validateEmail(value: string): string {
  const normalized = value.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new OnboardingValidationError(
      "Emergency contact email address is invalid.",
    );
  }

  return normalized;
}

/* =====================================================
   EMERGENCY CONTACT VALIDATION
===================================================== */

export function validateEmergencyContact(
  value: unknown,
): ValidatedEmergencyContact {
  if (!isRecord(value)) {
    throw new OnboardingValidationError(
      "Emergency contact information is required.",
    );
  }

  validateAllowedFields(value, [
    "fullName",
    "relationship",
    "phone",
    "alternativePhone",
    "email",
  ]);

  const fullName = requiredText(
    value.fullName,
    "Emergency contact full name",
    150,
  );

  const relationship = requiredText(
    value.relationship,
    "Emergency contact relationship",
    80,
  ).toLowerCase();

  if (
    !EMERGENCY_RELATIONSHIPS.some(
      (item) => item === relationship,
    )
  ) {
    throw new OnboardingValidationError(
      "Please select a valid emergency contact relationship.",
    );
  }

  const phone = validatePhone(
    requiredText(
      value.phone,
      "Emergency contact telephone number",
      40,
    ),
    "Emergency contact telephone number",
  );

  const alternativePhoneValue = optionalText(
    value.alternativePhone,
    "Alternative telephone number",
    40,
  );

  const alternativePhone = alternativePhoneValue
    ? validatePhone(
        alternativePhoneValue,
        "Alternative telephone number",
      )
    : null;

  const emailValue = optionalText(
    value.email,
    "Emergency contact email",
    254,
  );

  const email = emailValue
    ? validateEmail(emailValue)
    : null;

  return {
    fullName,
    relationship,
    phone,
    alternativePhone,
    email,
  };
}

/* =====================================================
   MAIN ONBOARDING SUBMISSION VALIDATION
===================================================== */

export function validateEmployeeOnboardingSubmission(
  value: unknown,
): ValidatedOnboardingSubmission {
  if (!isRecord(value)) {
    throw new OnboardingValidationError(
      "Invalid onboarding submission.",
    );
  }

  validateAllowedFields(value, [
    "employeeTelephone",
    "employeeCountry",
    "payrollPreference",
    "emergencyContact",
    "confirmed",
    "privacyAcknowledged",
  ]);

    const employeeTelephone = validatePhone(
    requiredText(
      value.employeeTelephone,
      "Telephone number",
      40,
    ),
    "Telephone number",
  );

  const employeeCountry = requiredText(
    value.employeeCountry,
    "Country",
    100,
  );

  const payrollPreference = value.payrollPreference;

  if (
    typeof payrollPreference !== "string" ||
    !PAYROLL_PREFERENCES.some(
      (item) => item === payrollPreference,
    )
  ) {
    throw new OnboardingValidationError(
      "Please select a valid payroll preference.",
    );
  }

  const emergencyContact =
    validateEmergencyContact(
      value.emergencyContact,
    );

  if (value.confirmed !== true) {
    throw new OnboardingValidationError(
      "Please confirm the employee declaration.",
    );
  }

  if (value.privacyAcknowledged !== true) {
    throw new OnboardingValidationError(
      "Please acknowledge the Employee Privacy Notice.",
    );
  }

  return {
    employeeTelephone,
    employeeCountry,
    payrollPreference:
      payrollPreference as PayrollPreference,

    emergencyContact,

    confirmed: true,

    privacyAcknowledged: true,
  };
}