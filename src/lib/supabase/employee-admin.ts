import "server-only";

import { createClient } from "@supabase/supabase-js";

export function createEmployeeAuthAdminClient() {
  const supabaseUrl =
    process.env.EMPLOYEE_AUTH_SUPABASE_URL;

  const supabaseSecretKey =
    process.env.EMPLOYEE_AUTH_SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error(
      "Employee authentication configuration is missing."
    );
  }

  return createClient(
    supabaseUrl,
    supabaseSecretKey,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    }
  );
}