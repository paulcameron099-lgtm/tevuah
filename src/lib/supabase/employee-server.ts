import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createEmployeeServerClient() {
  const cookieStore = await cookies();

  const url =
    process.env.EMPLOYEE_AUTH_SUPABASE_URL;

  const publishableKey =
    process.env.EMPLOYEE_AUTH_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new Error(
      "Employee authentication configuration is missing.",
    );
  }

  return createServerClient(url, publishableKey, {
    cookieOptions: {
      name: "tevuah-employee-auth",
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
    },

    cookies: {
      getAll() {
        return cookieStore.getAll();
      },

      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          cookieStore.set(name, value, options);
        }
      },
    },
  });
}