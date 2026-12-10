import "server-only";

import {
  createAdminClient,
} from "@/src/lib/supabase/admin";

import {
  getEligibleOnboardingRecord,
  type EligibleOnboardingRecord,
} from "@/src/lib/employee/onboarding-service";

import {
  isValidUuid,
} from "@/src/lib/employee/onboarding";

type VerifiedEmployeeIdentity = {
  id: string;
  email: string;
  email_confirmed_at?: string | null;
};

export async function getLinkedEmployeeOnboarding(
  user: VerifiedEmployeeIdentity,
): Promise<EligibleOnboardingRecord | null> {
  if (
    !isValidUuid(user.id) ||
    !user.email ||
    !user.email_confirmed_at
  ) {
    return null;
  }

  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("staff_onboarding")
    .select("id")
    .eq("external_employee_auth_user_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(
      "Unable to verify employee association.",
    );
  }

  if (!data) {
    return null;
  }

  const record = await getEligibleOnboardingRecord(
    data.id,
  );

  if (!record) {
    return null;
  }

  const authenticatedEmail =
    user.email.trim().toLowerCase();

  const registeredEmail =
    record.applicant.email.trim().toLowerCase();

  if (authenticatedEmail !== registeredEmail) {
    return null;
  }

  return record;
}