import "server-only";

import type { Metadata } from "next";

import {
  createEmployeeServerClient,
} from "@/src/lib/supabase/employee-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Employee Profile | Tevuah Reserve",
  robots: {
    index: false,
    follow: false,
  },
  referrer: "no-referrer",
};

export default async function EmployeeProfilePage() {
  const supabase = await createEmployeeServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (
    authError ||
    !user ||
    !user.email_confirmed_at
  ) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f2eb] p-6">
        <div className="w-full max-w-lg rounded-2xl border bg-white p-8 text-center">
          <h1 className="text-2xl font-semibold text-[#153c30]">
            Employee Authentication Required
          </h1>

          <p className="mt-4 text-sm leading-7 text-gray-600">
            Please authenticate using your registered
            employee account to access your profile.
          </p>
        </div>
      </main>
    );
  }

  const { data: profile, error } = await supabase
    .from("employee_profiles")
    .select("first_name, last_name, position_title")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f2eb] p-6">
        <div className="w-full max-w-lg rounded-2xl border bg-white p-8 text-center">
          <h1 className="text-2xl font-semibold text-[#153c30]">
            Employee Profile Unavailable
          </h1>

          <p className="mt-4 text-sm leading-7 text-gray-600">
            Please contact Human Resources regarding
            your employee profile.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f2eb]">

      <header className="border-b-4 border-[#b49a61] bg-[#153c30] px-6 py-7 text-white">
        <div className="mx-auto max-w-4xl">
          <h1 className="text-xl font-semibold tracking-wide">
            Tevuah Reserve
          </h1>

          <p className="mt-1 text-xs uppercase tracking-widest text-[#d8c69d]">
            Employee Services
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-12">

        <h2 className="text-3xl font-semibold text-[#153c30]">
          Employee Profile
        </h2>

        <p className="mt-3 text-sm text-gray-600">
          Welcome, {profile.first_name}.
        </p>

        <section className="mt-8 rounded-2xl border border-[#153c30]/10 bg-white p-8">

          <h3 className="text-lg font-semibold text-[#153c30]">
            Employment Information
          </h3>

          <div className="mt-6 grid gap-6 sm:grid-cols-2">

            <ProfileField
              label="First Name"
              value={profile.first_name}
            />

            <ProfileField
              label="Last Name"
              value={profile.last_name}
            />

            <ProfileField
              label="Email Address"
              value={user.email ?? ""}
            />

            <ProfileField
              label="Position"
              value={profile.position_title}
            />

          </div>

        </section>

        <footer className="mt-10 text-center text-xs text-gray-500">
          Tevuah Reserve — Employee Services
        </footer>

      </div>
    </main>
  );
}

function ProfileField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </p>

      <div className="mt-2 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
        {value}
      </div>
    </div>
  );
}