import "server-only";

import { cookies } from "next/headers";

import { createAdminClient } from "@/src/lib/supabase/admin";

import {
  ONBOARDING_AUTH_CONFIG,
  hashSessionToken,
  isValidSessionToken,
  isSessionActive,
  isExpired,
  type OnboardingSession,
} from "@/src/lib/employee/onboarding-auth";

import {
  getEligibleOnboardingRecord,
  type EligibleOnboardingRecord,
} from "@/src/lib/employee/onboarding-service";

export type AuthorizedEmployeeSession = {
  session: OnboardingSession;
  record: EligibleOnboardingRecord;
};

export async function getEmployeeOnboardingSession():
  Promise<AuthorizedEmployeeSession | null> {

  const cookieStore = await cookies();

  const sessionToken = cookieStore.get(
    ONBOARDING_AUTH_CONFIG.cookieName,
  )?.value;

  if (!isValidSessionToken(sessionToken)) {
    return null;
  }

  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("staff_onboarding_sessions")
    .select(`
      id,
      onboarding_id,
      session_token_hash,
      expires_at,
      revoked_at,
      created_at,
      last_activity_at
    `)
    .eq(
      "session_token_hash",
      hashSessionToken(sessionToken),
    )
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (error) {
    throw new Error(
      "Unable to validate employee onboarding session.",
    );
  }

  if (!data) {
    return null;
  }

  const session = data as OnboardingSession;

  if (!isSessionActive(session)) {
    return null;
  }

  const record = await getEligibleOnboardingRecord(
    session.onboarding_id,
  );

  if (!record) {
    return null;
  }

  const onboarding = record.onboarding;

  if (onboarding.onboarding_status !== "in_progress") {
    return null;
  }

  if (
    isExpired(onboarding.invitation_expires_at) ||
    onboarding.submitted_at ||
    onboarding.invitation_used_at
  ) {
    return null;
  }

  return {
    session,
    record,
  };
}