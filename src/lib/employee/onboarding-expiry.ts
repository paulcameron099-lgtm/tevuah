import "server-only";

export const ONBOARDING_VALIDITY_MINUTES = 60;

export function isOnboardingAccessExpired(
  expiresAt: string | null | undefined
): boolean {
  if (!expiresAt) {
    return true;
  }

  const expiry = Date.parse(expiresAt);

  if (!Number.isFinite(expiry)) {
    return true;
  }

  return expiry <= Date.now();
}

export function getOnboardingRemainingSeconds(
  expiresAt: string | null | undefined
): number {
  if (!expiresAt) {
    return 0;
  }

  const expiry = Date.parse(expiresAt);

  if (!Number.isFinite(expiry)) {
    return 0;
  }

  return Math.max(
    0,
    Math.floor((expiry - Date.now()) / 1000)
  );
}