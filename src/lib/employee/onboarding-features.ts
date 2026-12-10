
import "server-only";

export function getEmployeeOnboardingFeatures() {
  return {
    invitationAccessEnabled:
      process.env.EMPLOYEE_ONBOARDING_INVITATIONS_ENABLED === "true",

    submissionEnabled:
      process.env.EMPLOYEE_ONBOARDING_ENABLED === "true",

    photographUploadEnabled:
      process.env.EMPLOYEE_ONBOARDING_PHOTOGRAPH_ENABLED === "true",

    payrollProcessingEnabled: false,

    identityVerificationEnabled: false,
  };
}
