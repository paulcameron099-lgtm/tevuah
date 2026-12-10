import "server-only";

import { createClient } from "@supabase/supabase-js";

export function createEmployeeAuthClient() {
  const supabaseUrl =
    process.env.EMPLOYEE_AUTH_SUPABASE_URL;

  const supabasePublishableKey =
    process.env.EMPLOYEE_AUTH_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      "Employee authentication configuration is missing."
    );
  }

  return createClient(
    supabaseUrl,
    supabasePublishableKey,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    }
  );
}