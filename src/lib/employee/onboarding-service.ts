import "server-only";

import {
  createAdminClient,
} from "@/src/lib/supabase/admin";

import {
  canStartOnboarding,
  isValidUuid,
  type StaffOnboarding,
  type OnboardingApplicant,
} from "@/src/lib/employee/onboarding";

export type EligibleOnboardingRecord = {
  onboarding: StaffOnboarding;
  applicant: OnboardingApplicant;
};

/* ----------------------------------------
   GET ELIGIBLE ONBOARDING RECORD
---------------------------------------- */

export async function getEligibleOnboardingRecord(
  onboardingId: string,
): Promise<EligibleOnboardingRecord | null> {
  if (!isValidUuid(onboardingId)) {
    return null;
  }

  const supabase = createAdminClient();

  const {
    data: eligible,
    error: eligibilityError,
  } = await supabase.rpc(
    "staff_onboarding_is_eligible",
    {
      p_onboarding_id: onboardingId,
    },
  );

  if (eligibilityError) {
    throw new Error(
      "Unable to verify onboarding eligibility.",
    );
  }

  if (eligible !== true) {
    return null;
  }

  const {
    data: onboarding,
    error: onboardingError,
  } = await supabase
    .from("staff_onboarding")
    .select("*")
    .eq("id", onboardingId)
    .maybeSingle();

  if (onboardingError) {
    throw new Error(
      "Unable to retrieve onboarding record.",
    );
  }

  if (!onboarding) {
    return null;
  }

  const {
    data: applicant,
    error: applicantError,
  } = await supabase
    .from("staff_applicants")
    .select(`
      id,
      first_name,
      last_name,
      email,
      position_title,
      offer_accepted_at,
      recruitment_status
    `)
    .eq("id", onboarding.applicant_id)
    .maybeSingle();

  if (applicantError) {
    throw new Error(
      "Unable to retrieve applicant record.",
    );
  }

  if (!applicant) {
    return null;
  }

  const onboardingRecord =
    onboarding as StaffOnboarding;

  const applicantRecord =
    applicant as OnboardingApplicant;

  if (
    !canStartOnboarding(
      applicantRecord,
      onboardingRecord,
    )
  ) {
    return null;
  }

  return {
    onboarding: onboardingRecord,
    applicant: applicantRecord,
  };
}