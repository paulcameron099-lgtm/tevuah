import "server-only";

import {
  authorizeEmployeeOnboarding,
} from "@/src/lib/employee/onboarding-authorization";

export type EmployeeOnboardingAccess =
  | {
      authorized: false;
      reason: "access_denied";
    }
  | {
      authorized: true;

      employee: {
        firstName: string;
        lastName: string;
        email: string;
        positionTitle: string;
      };

      onboarding: {
        id: string;
        applicantId: string;
        status: string;
        payrollPreference: string | null;
        identityVerificationStatus: string;
      };
    };

export async function getEmployeeOnboardingAccess():
  Promise<EmployeeOnboardingAccess> {

  const authorization =
    await authorizeEmployeeOnboarding();

  if (!authorization) {
    return {
      authorized: false,
      reason: "access_denied",
    };
  }

  const { record } = authorization;

  const { applicant, onboarding } = record;

  return {
    authorized: true,

    employee: {
      firstName: applicant.first_name,
      lastName: applicant.last_name,
      email: applicant.email,
      positionTitle: applicant.position_title,
    },

    onboarding: {
      id: onboarding.id,
      applicantId: applicant.id,
      status: onboarding.onboarding_status,
      payrollPreference: onboarding.payroll_preference,
      identityVerificationStatus:
        onboarding.identity_verification_status,
    },
  };
}