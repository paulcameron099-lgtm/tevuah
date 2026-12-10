import "server-only";

import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";

/* ----------------------------------------
   AUTHENTICATION SETTINGS
---------------------------------------- */

export const ONBOARDING_AUTH_CONFIG = {
  invitationValidityMinutes: 60,

  codeLength: 6,

  codeValidityMinutes: 10,

  maxVerificationAttempts: 5,

  resendIntervalSeconds: 60,

  maxCodeRequestsPerHour: 5,

  sessionValidityMinutes: 60,

  cookieName: "tevuah_employee_onboarding",
} as const;

/* ----------------------------------------
   TYPES
---------------------------------------- */

export type OnboardingVerification = {
  id: string;
  onboarding_id: string;
  code_hash: string;
  expires_at: string;
  attempt_count: number;
  consumed_at: string | null;
  invalidated_at: string | null;
  created_at: string;
  updated_at: string;
};

export type OnboardingSession = {
  id: string;
  onboarding_id: string;
  session_token_hash: string;
  expires_at: string;
  revoked_at: string | null;
  created_at: string;
  last_activity_at: string;
};

/* ----------------------------------------
   SERVER SECRET
---------------------------------------- */

function getAuthenticationSecret(): Buffer {
  const secret =
    process.env.EMPLOYEE_ONBOARDING_SECRET;

  if (
    !secret ||
    !/^[a-fA-F0-9]{64}$/.test(secret)
  ) {
    throw new Error(
      "Employee onboarding authentication secret is missing or invalid.",
    );
  }

  return Buffer.from(secret, "hex");
}

/* ----------------------------------------
   VERIFICATION CODE GENERATION
   Retained for existing compatibility.
---------------------------------------- */

export function generateVerificationCode(): string {
  return randomInt(0, 1_000_000)
    .toString()
    .padStart(
      ONBOARDING_AUTH_CONFIG.codeLength,
      "0",
    );
}

export function isValidVerificationCode(
  value: unknown,
): value is string {
  return (
    typeof value === "string" &&
    /^\d{6}$/.test(value)
  );
}

/* ----------------------------------------
   VERIFICATION CODE PROTECTION
---------------------------------------- */

export function hashVerificationCode(
  onboardingId: string,
  verificationId: string,
  code: string,
): string {
  if (!isValidVerificationCode(code)) {
    throw new Error(
      "Invalid verification code.",
    );
  }

  return createHmac(
    "sha256",
    getAuthenticationSecret(),
  )
    .update(
      JSON.stringify([
        "employee-onboarding-otp-v1",
        onboardingId,
        verificationId,
        code,
      ]),
    )
    .digest("hex");
}

export function verifyCodeHash(
  onboardingId: string,
  verificationId: string,
  code: string,
  storedHash: string,
): boolean {
  if (
    !isValidVerificationCode(code) ||
    !/^[a-fA-F0-9]{64}$/.test(storedHash)
  ) {
    return false;
  }

  const calculatedHash =
    hashVerificationCode(
      onboardingId,
      verificationId,
      code,
    );

  const expected = Buffer.from(
    storedHash,
    "hex",
  );

  const received = Buffer.from(
    calculatedHash,
    "hex",
  );

  return timingSafeEqual(
    expected,
    received,
  );
}

/* ----------------------------------------
   EXPIRATION UTILITIES
---------------------------------------- */

export function getVerificationExpiry(): string {
  return new Date(
    Date.now() +
      ONBOARDING_AUTH_CONFIG
        .codeValidityMinutes *
        60 *
        1000,
  ).toISOString();
}

export function getSessionExpiry(): string {
  return new Date(
    Date.now() +
      ONBOARDING_AUTH_CONFIG
        .sessionValidityMinutes *
        60 *
        1000,
  ).toISOString();
}

export function isExpired(
  expiresAt: string | null,
): boolean {
  if (!expiresAt) {
    return true;
  }

  const timestamp = Date.parse(expiresAt);

  return (
    !Number.isFinite(timestamp) ||
    timestamp <= Date.now()
  );
}

/* ----------------------------------------
   SESSION TOKEN UTILITIES
---------------------------------------- */

export function generateSessionToken(): string {
  return randomBytes(32).toString("hex");
}

export function isValidSessionToken(
  value: unknown,
): value is string {
  return (
    typeof value === "string" &&
    /^[a-f0-9]{64}$/.test(value)
  );
}

export function hashSessionToken(
  token: string,
): string {
  if (!isValidSessionToken(token)) {
    throw new Error(
      "Invalid employee session token.",
    );
  }

  return createHash("sha256")
    .update(token)
    .digest("hex");
}

/* ----------------------------------------
   VERIFICATION STATE
---------------------------------------- */

export function isVerificationActive(
  verification: OnboardingVerification,
): boolean {
  return (
    !verification.consumed_at &&
    !verification.invalidated_at &&
    !isExpired(verification.expires_at) &&
    verification.attempt_count <
      ONBOARDING_AUTH_CONFIG
        .maxVerificationAttempts
  );
}

/* ----------------------------------------
   SESSION STATE
---------------------------------------- */

export function isSessionActive(
  session: OnboardingSession,
): boolean {
  return (
    !session.revoked_at &&
    !isExpired(session.expires_at)
  );
}

/* ----------------------------------------
   COOKIE CONFIGURATION
---------------------------------------- */

export function getSessionCookieOptions() {
  return {
    httpOnly: true,

    secure:
      process.env.NODE_ENV === "production",

    sameSite: "strict" as const,

    path: "/",

    maxAge:
      ONBOARDING_AUTH_CONFIG
        .sessionValidityMinutes * 60,
  };
}

export function getExpiredSessionCookieOptions() {
  return {
    ...getSessionCookieOptions(),

    maxAge: 0,

    expires: new Date(0),
  };
}