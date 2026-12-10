"use client";

import { useState, type FormEvent } from "react";

import EmergencyContactFields, {
  EMPTY_EMERGENCY_CONTACT,
  type EmergencyContact,
} from "./emergency-contact-fields";

import PayrollPreferenceFields, {
  type PayrollPreference,
} from "./payroll-preference-fields";

import CompanyPhotographStatus from "./company-photograph-status";
import type { PhotographStatus } from "./company-photograph-status";

/* =====================================================
   TYPES
===================================================== */

type EmployeeOnboardingFormProps = {
  employee: {
    firstName: string;
    lastName: string;
    email: string;
    positionTitle: string;
    telephone?: string;
    country?: string;
  };

  submissionEnabled?: boolean;
    photographStatus?: PhotographStatus;
};

/* =====================================================
   STYLES
===================================================== */

const INPUT_CLASS =
  "w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700 outline-none";

/* =====================================================
   EMPLOYEE ONBOARDING FORM
===================================================== */

export default function EmployeeOnboardingForm({
  employee,
  submissionEnabled = false,
  photographStatus = "pending",
}: EmployeeOnboardingFormProps) {
  const [employeeTelephone, setEmployeeTelephone] =
  useState(employee.telephone ?? "");

const [employeeCountry, setEmployeeCountry] =
  useState(employee.country ?? "");
  const [payrollPreference, setPayrollPreference] =
    useState<PayrollPreference | "">("");

  const [emergencyContact, setEmergencyContact] =
    useState<EmergencyContact>({
      ...EMPTY_EMERGENCY_CONTACT,
    });

  const [confirmed, setConfirmed] = useState(false);

  const [privacyAcknowledged, setPrivacyAcknowledged] =
    useState(false);

  const [submitting, setSubmitting] = useState(false);

  const [submitted, setSubmitted] = useState(false);

  const [confirmationEmailSent, setConfirmationEmailSent] =
    useState(false);

  const [submissionReference, setSubmissionReference] =
    useState("");

  const [error, setError] = useState("");

  /* =====================================================
     FORM COMPLETION STATUS
  ===================================================== */

const isFormComplete =
  Boolean(employeeTelephone.trim()) &&
  Boolean(employeeCountry.trim()) &&
  Boolean(payrollPreference) &&
  Boolean(emergencyContact.fullName.trim()) &&
  Boolean(emergencyContact.relationship.trim()) &&
  Boolean(emergencyContact.phone.trim()) &&
  confirmed &&
  privacyAcknowledged;
  /* =====================================================
     HANDLE FORM SUBMISSION
  ===================================================== */

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!submissionEnabled || submitting || submitted) {
      return;
    }

    setError("");

    /* PAYROLL PREFERENCE VALIDATION */

    if (!payrollPreference) {
      setError("Please select your payroll preference.");
      return;
    }

    /* EMERGENCY CONTACT VALIDATION */

    if (
      !emergencyContact.fullName.trim() ||
      !emergencyContact.relationship.trim() ||
      !emergencyContact.phone.trim()
    ) {
      setError(
        "Please complete the required emergency contact fields.",
      );

      return;
    }

    /* EMPLOYEE DECLARATION VALIDATION */

    if (!confirmed) {
      setError(
        "Please confirm the employee declaration.",
      );

      return;
    }

    /* PRIVACY ACKNOWLEDGEMENT VALIDATION */

    if (!privacyAcknowledged) {
      setError(
        "Please acknowledge the Employee Privacy Notice.",
      );

      return;
    }
    /* EMPLOYEE CONTACT INFORMATION VALIDATION */

if (!employeeTelephone.trim()) {
  setError("Please enter your telephone number.");
  return;
}

if (!employeeCountry.trim()) {
  setError("Please enter your country.");
  return;
}

    try {
      setSubmitting(true);

      const response = await fetch(
        "/api/employee/onboarding",
        {
          method: "POST",

          credentials: "same-origin",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            employeeTelephone: employeeTelephone.trim(),
           employeeCountry: employeeCountry.trim(),
            payrollPreference,

            emergencyContact: {
              fullName:
                emergencyContact.fullName.trim(),

              relationship:
                emergencyContact.relationship.trim(),

              phone:
                emergencyContact.phone.trim(),

              alternativePhone:
                emergencyContact.alternativePhone.trim(),

              email:
                emergencyContact.email.trim(),
            },

            confirmed,

            privacyAcknowledged,
          }),
        },
      );

      const result = await response.json().catch(
        () => null,
      );

      /* EXPIRED OR INVALID ONBOARDING ACCESS */

      if (response.status === 401) {
        throw new Error(
          "Your onboarding access has expired. Please reopen your invitation email.",
        );
      }

      /* SUBMISSION CONFLICT */

      if (response.status === 409) {
        throw new Error(
          typeof result?.message === "string"
            ? result.message
            : "Your onboarding submission could not be accepted. Please contact the company.",
        );
      }

      /* ONBOARDING UNAVAILABLE */

      if (response.status === 503) {
        throw new Error(
          "Onboarding submission is currently unavailable. Please try again later.",
        );
      }

      /* GENERAL SUBMISSION ERROR */

      if (!response.ok || result?.success !== true) {
        throw new Error(
          typeof result?.message === "string"
            ? result.message
            : "Unable to submit onboarding information.",
        );
      }

      /* CONFIRMATION EMAIL STATUS */

      setConfirmationEmailSent(
        result.data?.confirmationEmailSent === true,
      );

      /* SUBMISSION REFERENCE */

      setSubmissionReference(
        typeof result.data?.reference === "string"
          ? result.data.reference
          : "",
      );

      /* SUCCESSFUL SUBMISSION */

      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  /* =====================================================
     SUCCESSFUL SUBMISSION SCREEN
  ===================================================== */

  if (submitted) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-[#153c30]/10 bg-white p-8 text-center"
      >
        {/* SUCCESS ICON */}

        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="h-8 w-8 text-[#153c30]"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />

            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m8 12 3 3 5-6"
            />
          </svg>
        </div>

        {/* SUCCESS HEADING */}

        <h2 className="text-2xl font-semibold text-[#153c30]">
          Onboarding Information Received
        </h2>

        <p className="mt-4 text-sm leading-7 text-gray-600">
          Thank you, {employee.firstName}. Your onboarding
          information has been successfully submitted
          to Tevuah Reserve.
        </p>

        {/* NEXT STEPS */}

        <div className="mt-6 rounded-xl border border-[#b49a61]/30 bg-[#f4f2eb]/50 p-5">
          <h3 className="text-sm font-semibold text-[#153c30]">
            What Happens Next?
          </h3>

          <p className="mt-3 text-sm leading-7 text-gray-600">
            Our team will review your submitted information
            and contact you regarding the next steps in
            your employment onboarding process.
          </p>

          {confirmationEmailSent ? (
            <p className="mt-3 text-sm leading-7 text-gray-600">
              A confirmation email has been sent to
              your registered email address.
            </p>
          ) : (
            <p className="mt-3 text-sm leading-7 text-gray-600">
              Your submission has been recorded.
              Email confirmation is currently unavailable.
              You do not need to submit the form again.
            </p>
          )}
        </div>

        {/* SUBMISSION REFERENCE */}

        {submissionReference && (
          <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
              Submission Reference
            </p>

            <p className="mt-2 break-all font-mono text-xs text-[#153c30]">
              {submissionReference}
            </p>
          </div>
        )}

        <p className="mt-6 text-sm font-medium text-[#153c30]">
          Welcome to Tevuah Reserve.
        </p>
      </div>
    );
  }

  /* =====================================================
     MAIN ONBOARDING FORM
  ===================================================== */

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-10"
    >
      {/* =================================================
          SECTION 01 — EMPLOYEE INFORMATION
      ================================================= */}

      <section>
        <SectionHeading
          number="01"
          title="Employee Information"
          description="Review your registered employment information."
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <ReadOnlyField
            label="First Name"
            value={employee.firstName}
          />

          <ReadOnlyField
            label="Last Name"
            value={employee.lastName}
          />

          <div className="sm:col-span-2">
            <ReadOnlyField
              label="Email Address"
              value={employee.email}
            />
          </div>
<label className="block">
  <span className="mb-2 block text-sm font-medium text-[#153c30]">
    Telephone Number
  </span>

  <input
    type="tel"
    value={employeeTelephone}
    onChange={(event) =>
      setEmployeeTelephone(event.target.value)
    }
    placeholder="Enter your telephone number"
    autoComplete="tel"
    disabled={submitting}
    required
    className={INPUT_CLASS}
  />
</label>

<label className="block">
  <span className="mb-2 block text-sm font-medium text-[#153c30]">
    Country
  </span>

  <input
    type="text"
    value={employeeCountry}
    onChange={(event) =>
      setEmployeeCountry(event.target.value)
    }
    placeholder="Enter your country"
    autoComplete="country-name"
    disabled={submitting}
    required
    className={INPUT_CLASS}
  />
</label>

          <div className="sm:col-span-2">
            <ReadOnlyField
              label="Assigned Position"
              value={employee.positionTitle}
            />
          </div>
        </div>
      </section>

      {/* =================================================
          SECTION 02 — PAYROLL INFORMATION
      ================================================= */}

      <PayrollPreferenceFields
        value={payrollPreference}
        onChange={setPayrollPreference}
        disabled={submitting}
      />

      {/* =================================================
          SECTION 03 — COMPANY IDENTIFICATION CARD
      ================================================= */}

      <section>
        <SectionHeading
          number="03"
          title="Company Identification Card"
          description="Employee photograph for company identification purposes."
        />

        <CompanyPhotographStatus status={photographStatus} />
      </section>

      {/* =================================================
          SECTION 05 — EMERGENCY CONTACT
      ================================================= */}

      <EmergencyContactFields
        value={emergencyContact}
        onChange={setEmergencyContact}
        disabled={submitting}
      />

      {/* =================================================
          SECTION 06 — EMPLOYEE DECLARATION
      ================================================= */}

      <section>
        <SectionHeading
          number="05"
          title="Employee Declaration"
          description="Review and confirm your onboarding information."
        />

        <div className="space-y-4">
          {/* EMPLOYEE INFORMATION DECLARATION */}

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) =>
                setConfirmed(event.target.checked)
              }
              disabled={submitting}
              required
              className="mt-1 h-4 w-4 shrink-0 accent-[#153c30]"
            />

            <span className="text-sm leading-6 text-gray-700">
              I confirm that the information I have
              provided is accurate and complete to the
              best of my knowledge.
            </span>
          </label>

          {/* EMPLOYEE PRIVACY ACKNOWLEDGEMENT */}

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
            <input
              type="checkbox"
              checked={privacyAcknowledged}
              onChange={(event) =>
                setPrivacyAcknowledged(
                  event.target.checked,
                )
              }
              disabled={submitting}
              required
              className="mt-1 h-4 w-4 shrink-0 accent-[#153c30]"
            />

            <span className="text-sm leading-6 text-gray-700">
              I acknowledge that I have read and understood
              the company&apos;s{" "}

              <a
                href="/employee/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#153c30] underline underline-offset-4"
              >
                Employee Privacy Notice
              </a>
              .
            </span>
          </label>
        </div>
      </section>

      {/* =================================================
          SUBMISSION ERROR MESSAGE
      ================================================= */}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* =================================================
          SUBMISSION BUTTON
      ================================================= */}

      <button
        type="submit"
        disabled={
          !submissionEnabled ||
          !isFormComplete ||
          submitting ||
          submitted
        }
        aria-busy={submitting}
        className="w-full rounded-lg bg-[#153c30] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#204b3c] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting
          ? "Submitting Onboarding Information..."
          : "Submit Onboarding Information"}
      </button>

      {/* =================================================
          SUBMISSION AVAILABILITY NOTICE
      ================================================= */}

      {!submissionEnabled && (
        <p className="text-center text-xs text-gray-500">
          Onboarding submission is not yet available.
        </p>
      )}
    </form>
  );
}

/* =====================================================
   SECTION HEADING COMPONENT
===================================================== */

function SectionHeading({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-5 border-b border-[#b49a61]/30 pb-4">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9b814b]">
        Section {number}
      </p>

      <h2 className="mt-2 text-xl font-semibold text-[#153c30]">
        {title}
      </h2>

      {description && (
        <p className="mt-2 text-sm leading-6 text-gray-500">
          {description}
        </p>
      )}
    </div>
  );
}

/* =====================================================
   READ-ONLY EMPLOYEE INFORMATION FIELD
===================================================== */

function ReadOnlyField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-[#153c30]">
        {label}
      </span>

      <input
        type="text"
        value={value}
        readOnly
        className={INPUT_CLASS}
      />
    </label>
  );
}