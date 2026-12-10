import "server-only";

import {
  getEmployeeOnboardingSession,
  type AuthorizedEmployeeSession,
} from "@/src/lib/employee/onboarding-session";

export async function authorizeEmployeeOnboarding():
  Promise<AuthorizedEmployeeSession | null> {
  return await getEmployeeOnboardingSession();
}