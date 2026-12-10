import "server-only";

import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { createAdminClient } from "@/src/lib/supabase/admin";
import { getCurrentUser } from "@/src/lib/auth/get-current-user";

import EmployeeOnboardingReview from "@/src/components/admin/staff/employee-onboarding-review";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* =====================================================
   FORMAT DATE
===================================================== */

function formatDate(value: string | null) {
  if (!value) {
    return "Not available";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return (
    new Intl.DateTimeFormat("en-US", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: "UTC",
    }).format(date) + " UTC"
  );
}

/* =====================================================
   FORMAT STATUS
===================================================== */

function formatStatus(value: string | null) {
  if (!value) {
    return "Not available";
  }

  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase(),
    );
}

/* =====================================================
   STATUS BADGE
===================================================== */

function StatusBadge({
  status,
}: {
  status: string | null;
}) {
  const normalized =
    status?.toLowerCase() ?? "";

  let className =
    "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";

  if (
    [
      "submitted",
      "completed",
      "sent",
      "approved",
      "verified",
    ].includes(normalized)
  ) {
    className =
      "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400";
  } else if (
    [
      "pending",
      "not_started",
    ].includes(normalized)
  ) {
    className =
      "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400";
  } else if (
    [
      "invitation_sent",
      "in_progress",
      "sending",
    ].includes(normalized)
  ) {
    className =
      "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400";
  } else if (
    [
      "failed",
      "rejected",
    ].includes(normalized)
  ) {
    className =
      "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400";
  }

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${className}`}
    >
      {formatStatus(status)}
    </span>
  );
}

/* =====================================================
   INFORMATION FIELD
===================================================== */

function InformationField({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
      <dt className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
        {label}
      </dt>

      <dd className="mt-2 break-words text-sm font-semibold text-gray-900 dark:text-gray-100">
        {value || "Not provided"}
      </dd>
    </div>
  );
}

/* =====================================================
   STATUS FIELD
===================================================== */

function StatusField({
  label,
  status,
}: {
  label: string;
  status: string | null;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
      <dt className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
        {label}
      </dt>

      <dd className="mt-3">
        <StatusBadge status={status} />
      </dd>
    </div>
  );
}

/* =====================================================
   SECTION COMPONENT
===================================================== */

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-900">
      <div className="mb-6 border-b border-gray-200 pb-4 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-[#153c30] dark:text-white">
          {title}
        </h2>

        {description && (
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            {description}
          </p>
        )}
      </div>

      {children}
    </section>
  );
}

/* =====================================================
   EMPLOYEE ONBOARDING REVIEW PAGE
===================================================== */

export default async function EmployeeOnboardingReviewPage({
  params,
}: PageProps) {
  /* =================================================
     ADMIN AUTHORIZATION
  ================================================= */

  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/login");
  }

  if (
    currentUser.role !== "admin" &&
    currentUser.role !== "super_admin"
  ) {
    redirect("/dashboard");
  }

  /* =================================================
     VALIDATE APPLICANT ID
  ================================================= */

  const { id } = await params;

  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  const supabase = createAdminClient();

  /* =================================================
     RETRIEVE EMPLOYEE INFORMATION
  ================================================= */

  const {
    data: applicant,
    error: applicantError,
  } = await supabase
    .from("staff_applicants")
    .select(`
      id,
      first_name,
      last_name,
      email,
      position_title,
      recruitment_status,
      offer_accepted_at
    `)
    .eq("id", id)
    .maybeSingle();

  if (applicantError) {
    console.error(
      "[EMPLOYEE ONBOARDING REVIEW] Employee retrieval failed.",
    );

    throw new Error(
      "Unable to retrieve employee information.",
    );
  }

  if (!applicant) {
    notFound();
  }

  /* =================================================
     RETRIEVE ONBOARDING INFORMATION
  ================================================= */

  const {
    data: onboarding,
    error: onboardingError,
  } = await supabase
    .from("staff_onboarding")
    .select(`
      id,
      applicant_id,
      onboarding_status,
      payroll_preference,
      payroll_setup_status,
      identity_verification_status,
      photograph_status,
      invitation_sent_at,
      invitation_expires_at,
      submitted_at,
      emergency_contact_name,
      emergency_contact_relationship,
      emergency_contact_phone,
      emergency_contact_alternative_phone,
      emergency_contact_email,
      employee_declaration_accepted_at,
      privacy_notice_acknowledged_at,
      notification_status,
      notification_sent_at
    `)
    .eq("applicant_id", applicant.id)
    .maybeSingle();

  if (onboardingError) {
    console.error(
      "[EMPLOYEE ONBOARDING REVIEW] Onboarding retrieval failed.",
    );

    throw new Error(
      "Unable to retrieve employee onboarding information.",
    );
  }

  /* =================================================
     DERIVED INFORMATION
  ================================================= */

  const employeeName =
    `${applicant.first_name} ${applicant.last_name}`.trim();

  const hasSubmitted = Boolean(
    onboarding?.submitted_at,
  );

  /* =================================================
     PAGE CONTENT
  ================================================= */

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9b814b]">
            Staff Management
          </p>

          <h1 className="mt-2 text-3xl font-semibold text-[#153c30] dark:text-white">
            Employee Onboarding
          </h1>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Review onboarding information for{" "}
            {employeeName}.
          </p>
        </div>

        <Link
          href={`/admin/staff/${applicant.id}`}
          className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          Back to Employee
        </Link>
      </div>

      {/* EMPLOYEE INFORMATION */}

      <Section
        title="Employee Information"
        description="Registered employment and recruitment details."
      >
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

          <InformationField
            label="First Name"
            value={applicant.first_name}
          />

          <InformationField
            label="Last Name"
            value={applicant.last_name}
          />

          <InformationField
            label="Email Address"
            value={applicant.email}
          />

          <InformationField
            label="Assigned Position"
            value={applicant.position_title}
          />

          <InformationField
            label="Recruitment Status"
            value={formatStatus(
              applicant.recruitment_status,
            )}
          />

          <InformationField
            label="Employment Offer Accepted"
            value={formatDate(
              applicant.offer_accepted_at,
            )}
          />

        </dl>
      </Section>

      {/* ONBOARDING RECORD */}

      {!onboarding ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-900 dark:bg-amber-950/30">

          <h2 className="font-semibold text-amber-800 dark:text-amber-300">
            Onboarding Not Started
          </h2>

          <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">
            No onboarding record has been created for
            this employee.
          </p>

        </div>
      ) : (
        <>

          {/* SUBMISSION SUMMARY */}

          {hasSubmitted && (
            <div className="rounded-xl border border-green-200 bg-green-50 p-6 dark:border-green-900 dark:bg-green-950/30">

              <h2 className="font-semibold text-green-800 dark:text-green-300">
                Onboarding Information Received
              </h2>

              <p className="mt-2 text-sm leading-6 text-green-700 dark:text-green-400">
                This employee has submitted their
                onboarding information.
                The submitted information is available
                for administrative review.
              </p>

              <p className="mt-3 text-xs text-green-700 dark:text-green-400">
                Submitted on{" "}
                {formatDate(onboarding.submitted_at)}
              </p>

            </div>
          )}

          {/* ONBOARDING STATUS */}

          <Section
            title="Onboarding Status"
            description="Invitation and submission information."
          >
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

              <InformationField
                label="Onboarding Reference"
                value={onboarding.id}
              />

              <StatusField
                label="Current Status"
                status={
                  onboarding.onboarding_status
                }
              />

              <InformationField
                label="Invitation Sent"
                value={formatDate(
                  onboarding.invitation_sent_at,
                )}
              />

              <InformationField
                label="Invitation Expiration"
                value={formatDate(
                  onboarding.invitation_expires_at,
                )}
              />

              <InformationField
                label="Submitted At"
                value={formatDate(
                  onboarding.submitted_at,
                )}
              />

            </dl>
          </Section>

          {/* PAYROLL, PHOTOGRAPH AND IDENTITY REVIEW */}

          <EmployeeOnboardingReview
            payrollPreference={
              onboarding.payroll_preference
            }
            payrollSetupStatus={
              onboarding.payroll_setup_status
            }
            identityVerificationStatus={
              onboarding.identity_verification_status
            }
            photographStatus={
              onboarding.photograph_status
            }
          />

          {/* EMERGENCY CONTACT INFORMATION */}

          <Section
            title="Emergency Contact Information"
            description="Emergency contact details provided by the employee."
          >
            {hasSubmitted ? (
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                <InformationField
                  label="Full Name"
                  value={
                    onboarding.emergency_contact_name
                  }
                />

                <InformationField
                  label="Relationship"
                  value={
                    onboarding.emergency_contact_relationship
                      ? formatStatus(
                          onboarding.emergency_contact_relationship,
                        )
                      : null
                  }
                />

                <InformationField
                  label="Telephone Number"
                  value={
                    onboarding.emergency_contact_phone
                  }
                />

                <InformationField
                  label="Alternative Telephone"
                  value={
                    onboarding.emergency_contact_alternative_phone
                  }
                />

                <InformationField
                  label="Email Address"
                  value={
                    onboarding.emergency_contact_email
                  }
                />

              </dl>
            ) : (
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">

                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Emergency contact information will
                  appear here after the employee
                  submits their onboarding form.
                </p>

              </div>
            )}
          </Section>

          {/* EMPLOYEE DECLARATIONS */}

          <Section
            title="Employee Declarations"
            description="Employee declaration and privacy notice acknowledgement."
          >
            <dl className="grid gap-4 sm:grid-cols-2">

              <InformationField
                label="Employee Declaration Accepted"
                value={formatDate(
                  onboarding.employee_declaration_accepted_at,
                )}
              />

              <InformationField
                label="Privacy Notice Acknowledged"
                value={formatDate(
                  onboarding.privacy_notice_acknowledged_at,
                )}
              />

            </dl>
          </Section>

          {/* COMPANY EMAIL NOTIFICATION */}

          <Section
            title="Company Notification"
            description="Delivery status of the onboarding notification email."
          >
            <dl className="grid gap-4 sm:grid-cols-2">

              <StatusField
                label="Email Delivery Status"
                status={
                  onboarding.notification_status
                }
              />

              <InformationField
                label="Notification Sent At"
                value={formatDate(
                  onboarding.notification_sent_at,
                )}
              />

            </dl>

            {/* EMAIL STATUS INFORMATION */}

            {hasSubmitted &&
              onboarding.notification_status ===
                "sent" && (
                <div className="mt-5 rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-900 dark:bg-green-950/30">

                  <p className="text-sm text-green-700 dark:text-green-400">
                    The company notification email was
                    reported as successfully sent.
                  </p>

                </div>
              )}

            {hasSubmitted &&
              onboarding.notification_status ===
                "failed" && (
                <div
                  role="alert"
                  className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30"
                >

                  <p className="text-sm font-semibold text-red-800 dark:text-red-300">
                    Company Notification Failed
                  </p>

                  <p className="mt-2 text-sm leading-6 text-red-700 dark:text-red-400">
                    The employee onboarding information
                    has been saved successfully, but
                    the company notification email
                    could not be sent.
                    The submitted information remains
                    available for review on this page.
                  </p>

                </div>
              )}

            {hasSubmitted &&
              [
                "pending",
                "sending",
              ].includes(
                onboarding.notification_status,
              ) && (
                <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">

                  <p className="text-sm text-amber-700 dark:text-amber-400">
                    The company notification has not
                    yet been confirmed as sent.
                    Refresh this page to check its
                    recorded status.
                  </p>

                </div>
              )}

          </Section>

          {/* CONFIDENTIALITY NOTICE */}

          <div className="rounded-xl border border-[#b49a61]/30 bg-[#f4f2eb]/60 p-5 dark:border-gray-700 dark:bg-gray-900">

            <h3 className="text-sm font-semibold text-[#153c30] dark:text-white">
              Confidential Employee Information
            </h3>

            <p className="mt-2 text-xs leading-6 text-gray-600 dark:text-gray-400">
              This information is intended for authorized
              company administrators and legitimate
              employment administration purposes.
              Do not disclose employee or emergency
              contact information to unauthorized
              individuals.
            </p>

          </div>

        </>
      )}
    </div>
  );
}