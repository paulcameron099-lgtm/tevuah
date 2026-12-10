import "server-only";

import {
  getEmployeeOnboardingSession,
  type AuthorizedEmployeeSession,
} from "@/src/lib/employee/onboarding-session";

export async function authorizeEmployeeOnboarding():
  Promise<AuthorizedEmployeeSession | null> {

  const authorization =
    await getEmployeeOnboardingSession();

  if (!authorization) {
    return null;
  }

  return authorization;
}