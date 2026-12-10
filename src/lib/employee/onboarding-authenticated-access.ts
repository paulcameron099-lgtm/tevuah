import "server-only";

import {
  createEmployeeServerClient,
} from "@/src/lib/supabase/employee-server";

import {
  getLinkedEmployeeOnboarding,
} from "@/src/lib/employee/onboarding-identity";

import {
  getEmployeeOnboardingFeatures,
} from "@/src/lib/employee/onboarding-features";

import {
  type EligibleOnboardingRecord,
} from "@/src/lib/employee/onboarding-service";

export async function getAuthenticatedEmployeeAccess():
  Promise<EligibleOnboardingRecord | null> {

  const features = getEmployeeOnboardingFeatures();

  if (!features.invitationAccessEnabled) {
    return null;
  }

  const supabase = await createEmployeeServerClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (
    error ||
    !user ||
    !user.email ||
    !user.email_confirmed_at
  ) {
    return null;
  }

  return getLinkedEmployeeOnboarding({
    id: user.id,
    email: user.email,
    email_confirmed_at: user.email_confirmed_at,
  });
}