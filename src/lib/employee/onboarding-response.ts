import "server-only";

import { NextResponse } from "next/server";

const RESPONSE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  Pragma: "no-cache",
  "X-Content-Type-Options": "nosniff",
};

export function onboardingSuccess(
  message: string,
  data?: Record<string, unknown>,
  status = 200,
) {
  return NextResponse.json(
    {
      success: true,
      message,
      ...(data ? { data } : {}),
    },
    {
      status,
      headers: RESPONSE_HEADERS,
    },
  );
}

export function onboardingError(
  message: string,
  status = 400,
) {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    {
      status,
      headers: RESPONSE_HEADERS,
    },
  );
}

export function onboardingUnexpectedError() {
  return onboardingError(
    "Something went wrong. Please try again later.",
    500,
  );
}

export function onboardingUnauthorized() {
  return onboardingError(
    "Your onboarding session is invalid or has expired.",
    401,
  );
}