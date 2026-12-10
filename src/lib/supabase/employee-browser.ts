"use client";

import { createBrowserClient } from "@supabase/ssr";

export function createEmployeeBrowserClient() {
  const url =
    process.env.NEXT_PUBLIC_EMPLOYEE_AUTH_SUPABASE_URL;

  const publishableKey =
    process.env.NEXT_PUBLIC_EMPLOYEE_AUTH_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new Error(
      "Employee authentication configuration is missing.",
    );
  }

  return createBrowserClient(url, publishableKey, {
    cookieOptions: {
      name: "tevuah-employee-auth",
      path: "/employee",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    },
  });
}