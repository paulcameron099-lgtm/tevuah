import "server-only";

import { NextRequest, NextResponse } from "next/server";

import {
  createEmployeeServerClient,
} from "@/src/lib/supabase/employee-server";

import {
  getEmployeeOnboardingFeatures,
} from "@/src/lib/employee/onboarding-features";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const features = getEmployeeOnboardingFeatures();

  const destination = new URL(
    "/employee/onboarding",
    request.url,
  );

  function redirectWithError(error: string) {
    const url = new URL(destination);

    url.searchParams.set("error", error);

    const response = NextResponse.redirect(url);

    response.headers.set(
      "Cache-Control",
      "no-store, max-age=0",
    );

    response.headers.set(
      "Referrer-Policy",
      "no-referrer",
    );

    return response;
  }

  if (!features.invitationAccessEnabled) {
    return redirectWithError("onboarding_unavailable");
  }

  const code = request.nextUrl.searchParams.get("code");

  if (!code) {
    return redirectWithError("invalid_authentication");
  }

  try {
    const supabase = await createEmployeeServerClient();

    const { error: exchangeError } =
      await supabase.auth.exchangeCodeForSession(code);

    if (exchangeError) {
      return redirectWithError("authentication_failed");
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (
      userError ||
      !user ||
      !user.email ||
      !user.email_confirmed_at
    ) {
      await supabase.auth.signOut();

      return redirectWithError("authentication_failed");
    }

    const response = NextResponse.redirect(destination);

    response.headers.set(
      "Cache-Control",
      "no-store, max-age=0",
    );

    response.headers.set(
      "Referrer-Policy",
      "no-referrer",
    );

    return response;
  } catch {
    return redirectWithError("authentication_failed");
  }
}