import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Employee Privacy Notice | Tevuah Reserve",
  description:
    "Information about employee onboarding data processing.",
  robots: {
    index: false,
    follow: false,
  },
};

const sections = [
  {
    title: "1. Purpose of This Notice",
    content:
      "This notice explains how information submitted through the Tevuah Reserve employee onboarding portal is intended to be collected, used and managed for employment administration.",
  },
  {
    title: "2. Information Collected",
    content:
      "The basic onboarding portal processes registered employee information, employment details, payroll preferences, emergency contact information and employee declarations.",
  },
  {
    title: "3. Use of Employee Information",
    content:
      "Employee information is used to administer onboarding, maintain employment records, coordinate payroll arrangements and support employment-related communications.",
  },
  {
    title: "4. Access to Information",
    content:
      "Access to submitted onboarding information is restricted to authorized personnel responsible for employment administration and related company operations.",
  },
  {
    title: "5. Information Security",
    content:
      "Employees should not submit passwords, full banking credentials, Social Security numbers or government identity documents through this basic onboarding portal or ordinary email.",
  },
  {
    title: "6. Emergency Contact Information",
    content:
      "Emergency contact information is intended for use when an employment-related emergency requires contacting the designated individual. Employees should inform their designated emergency contact before providing their information.",
  },
  {
    title: "7. Information Retention",
    content:
      "Employee information should be retained only for legitimate employment administration purposes and applicable legal recordkeeping requirements, in accordance with the company's approved retention policy.",
  },
  {
    title: "8. Employee Requests",
    content:
      "Employees may contact the company through its established employment communication channels to request information about their records, report inaccuracies or raise privacy-related concerns.",
  },
];

export default function EmployeePrivacyPage() {
  return (
    <main className="min-h-screen bg-[#f4f2eb]">
      <header className="bg-[#153c30] px-6 py-7">
        <div className="mx-auto max-w-5xl">
          <p className="text-xl font-semibold tracking-[0.18em] text-white">
            TEVUAH RESERVE
          </p>

          <p className="mt-2 text-xs uppercase tracking-[0.2em] text-[#d4c398]">
            Employee Services
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-5 py-12">
        <div className="mb-8">
          <Link
            href="/employee/onboarding"
            className="text-sm font-medium text-[#153c30] hover:underline"
          >
            &larr; Back to Employee Onboarding
          </Link>
        </div>

        <article className="rounded-2xl border border-[#b49a61]/20 bg-white p-7 shadow-sm sm:p-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9b814b]">
            Employee Information
          </p>

          <h1 className="mt-4 text-3xl font-semibold text-[#153c30] sm:text-4xl">
            Employee Privacy Notice
          </h1>

          <p className="mt-4 text-sm leading-7 text-gray-600">
            Please review this notice before submitting
            your employee onboarding information.
          </p>

          <div className="mt-8 space-y-8">
            {sections.map((section) => (
              <section
                key={section.title}
                className="border-t border-gray-100 pt-6"
              >
                <h2 className="text-lg font-semibold text-[#153c30]">
                  {section.title}
                </h2>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {section.content}
                </p>
              </section>
            ))}
          </div>

          <div className="mt-10 border-t border-[#b49a61]/30 pt-6">
            <Link
              href="/employee/onboarding"
              className="inline-flex rounded-lg bg-[#153c30] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#204b3c]"
            >
              Return to Employee Onboarding
            </Link>
          </div>
        </article>

        <footer className="mt-8 text-center text-xs text-gray-500">
          © {new Date().getFullYear()} Tevuah Reserve.
          All rights reserved.
        </footer>
      </div>
    </main>
  );
}