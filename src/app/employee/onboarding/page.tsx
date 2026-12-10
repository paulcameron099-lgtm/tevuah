import "server-only";

import type { Metadata } from "next";

import EmployeeOnboardingForm from "@/src/components/employee/employee-onboarding-form";

import {
  getEmployeeOnboardingAccess,
} from "@/src/lib/employee/onboarding-access";

import {
  getEmployeeOnboardingFeatures,
} from "@/src/lib/employee/onboarding-features";

import EmployeeOnboardingAccess from
  "@/src/components/employee/employee-onboarding-access";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Employee Onboarding | Tevuah Reserve",
  description: "Tevuah Reserve employee onboarding portal.",

  robots: {
    index: false,
    follow: false,
  },

  referrer: "no-referrer",
};

export default async function EmployeeOnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string | string[];
  }>;
}) {
  const params = await searchParams;

  const invitationToken =
    typeof params.token === "string"
      ? params.token
      : "";
  const features =
    getEmployeeOnboardingFeatures();

  const access = features.invitationAccessEnabled
    ? await getEmployeeOnboardingAccess()
    : null;

  const employee = access?.authorized
    ? access.employee
    : null;

  return (
    <main className="min-h-screen bg-[#f4f2eb]">

      {/* HEADER */}

      <header className="border-b border-[#b49a61]/30 bg-[#153c30]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">

          <div>
            <p className="text-xl font-semibold tracking-[0.18em] text-white">
              TEVUAH RESERVE
            </p>

            <p className="mt-1 text-[10px] uppercase tracking-[0.25em] text-[#d4c398]">
              Employee Services
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#d4c398]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"
              />

              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m9 12 2 2 4-4"
              />
            </svg>

            Employee Portal
          </div>

        </div>
      </header>

      {/* MAIN CONTENT */}

      <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">

        <div className="mb-10 text-center">

          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#9b814b]">
            Employee Onboarding
          </p>

          <h1 className="mt-4 text-3xl font-semibold text-[#153c30] sm:text-4xl">
            {employee
              ? `Welcome, ${employee.firstName}`
              : "Welcome to Tevuah Reserve"}
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-gray-600">
            {employee
              ? "Please review your employment information and complete the available onboarding requirements."
              : "Please access this page using your personal onboarding invitation."}
          </p>

        </div>

        {/* AUTHORIZED INVITATION */}

        {employee && access?.authorized ? (

          <div className="space-y-6">

            <div className="rounded-xl border border-green-200 bg-green-50 p-4">

              <div className="flex items-center gap-3">

                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="h-6 w-6 shrink-0 text-green-700"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />

                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m8 12 3 3 5-6"
                  />
                </svg>

                <div>
                  <p className="text-sm font-semibold text-green-800">
                    Onboarding Invitation Accepted
                  </p>

                  <p className="mt-1 text-xs text-green-700">
                    You may complete your available
                    onboarding requirements.
                  </p>
                </div>

              </div>

            </div>

            <div className="rounded-2xl border border-[#b49a61]/20 bg-white p-6 shadow-sm sm:p-10">

              <EmployeeOnboardingForm
              employee={{
                firstName: employee.firstName,
                lastName: employee.lastName,
                email: employee.email,
                positionTitle: employee.positionTitle,
              }}
              submissionEnabled={
                features.invitationAccessEnabled &&
                features.submissionEnabled
              }
              photographStatus={access.onboarding.photographStatus}
            />

            </div>

          </div>
                  ) : features.invitationAccessEnabled && invitationToken ? (

          <EmployeeOnboardingAccess
            token={invitationToken}
          />

        ) : (

          /* UNAVAILABLE OR INVALID INVITATION */

          <div className="mx-auto max-w-lg rounded-2xl border border-[#b49a61]/20 bg-white p-7 shadow-sm sm:p-10">

            <div className="text-center">

              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#153c30]/5">

                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="h-8 w-8 text-[#153c30]"
                  aria-hidden="true"
                >
                  <rect
                    x="4"
                    y="10"
                    width="16"
                    height="11"
                    rx="2"
                  />

                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8 10V7a4 4 0 0 1 8 0v3"
                  />
                </svg>

              </div>

              <h2 className="text-xl font-semibold text-[#153c30]">
                Onboarding Invitation Required
              </h2>

              <p className="mt-3 text-sm leading-6 text-gray-500">
                {features.invitationAccessEnabled
                  ? "Your onboarding invitation may be missing, expired or no longer available."
                  : "Employee onboarding is not currently available."}
              </p>

              <div className="mt-6 rounded-lg border border-[#b49a61]/20 bg-[#f4f2eb]/50 p-4">

                <p className="text-xs leading-6 text-gray-600">
                  Please reopen the onboarding invitation
                  sent to your email address or contact
                  the company for assistance.
                </p>

              </div>

            </div>

          </div>

        )}

        {/* PRIVACY INFORMATION */}

        <div className="mx-auto mt-8 max-w-2xl text-center">

          <a
            href="/employee/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block text-xs font-medium text-[#153c30] underline underline-offset-4"
          >
            Employee Privacy Notice
          </a>

        </div>

      </div>

      {/* FOOTER */}

      <footer className="border-t border-[#b49a61]/20 px-6 py-8 text-center">

        <p className="text-xs font-medium tracking-wider text-[#153c30]">
          TEVUAH RESERVE
        </p>

        <p className="mt-2 text-xs text-gray-500">
          © {new Date().getFullYear()} Tevuah Reserve.
          All rights reserved.
        </p>

        <p className="mt-2 text-xs text-gray-500">
          Employee Onboarding Portal
        </p>

      </footer>

    </main>
  );
}