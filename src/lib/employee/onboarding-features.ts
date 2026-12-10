import "server-only";

export function getEmployeeOnboardingFeatures() {
  return {
    invitationAccessEnabled:
      process.env.EMPLOYEE_ONBOARDING_INVITATIONS_ENABLED === "true",

    submissionEnabled:
      process.env.EMPLOYEE_ONBOARDING_ENABLED === "true",

    photographUploadEnabled: false,

    payrollProcessingEnabled: false,

    identityVerificationEnabled: false,
  };
}