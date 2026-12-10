import "server-only";

type EmployeeOnboardingReviewProps = {
  payrollPreference: string | null;
  payrollSetupStatus: string | null;
  identityVerificationStatus: string | null;
  photographStatus: string | null;
};

function formatStatus(value: string | null) {
  if (!value) return "Pending";

  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase(),
    );
}

function formatPayrollPreference(
  value: string | null,
) {
  switch (value) {
    case "direct_deposit":
      return "Direct Deposit";
    case "check":
      return "Check";
    case "other":
      return "Other Payment Arrangement";
    default:
      return "Not Provided";
  }
}

function StatusBadge({
  status,
}: {
  status: string | null;
}) {
  const normalized = status?.toLowerCase();

  const successful = [
    "verified",
    "approved",
    "completed",
  ].includes(normalized ?? "");

  const failed = [
    "failed",
    "rejected",
  ].includes(normalized ?? "");

  const color = successful
    ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
    : failed
      ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
      : "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300";

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${color}`}
    >
      {formatStatus(status)}
    </span>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
      <dt className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
        {label}
      </dt>

      <dd className="mt-2 break-words text-sm font-semibold text-gray-900 dark:text-white">
        {value}
      </dd>
    </div>
  );
}

function DocumentPlaceholder({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center dark:border-gray-700 dark:bg-gray-900/40">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="mb-4 h-10 w-10 text-gray-400"
        aria-hidden="true"
      >
        <rect
          x="3"
          y="5"
          width="18"
          height="14"
          rx="2"
        />
        <circle cx="8" cy="10" r="2" />
        <path d="M5 16c0-3 6-3 6 0M14 9h4M14 13h4" />
      </svg>

      <p className="text-sm font-semibold text-gray-900 dark:text-white">
        {title}
      </p>

      <p className="mt-2 max-w-xs text-xs leading-5 text-gray-500 dark:text-gray-400">
        {description}
      </p>
    </div>
  );
}

export default function EmployeeOnboardingReview({
  payrollPreference,
  payrollSetupStatus,
  identityVerificationStatus,
  photographStatus,
}: EmployeeOnboardingReviewProps) {
  const sectionClass =
    "rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900";

  const headingClass =
    "text-lg font-semibold text-gray-900 dark:text-white";

  const descriptionClass =
    "mt-1 text-sm text-gray-500 dark:text-gray-400";

  return (
    <div className="space-y-6">

      {/* Payroll Information */}

      <section className={sectionClass}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className={headingClass}>
              Payroll Information
            </h2>

            <p className={descriptionClass}>
              Employee payment preference and
              payroll setup status.
            </p>
          </div>

          <StatusBadge
            status={payrollSetupStatus}
          />
        </div>

        <dl className="grid gap-4 sm:grid-cols-2">
          <Detail
            label="Payment Method"
            value={formatPayrollPreference(
              payrollPreference,
            )}
          />

          <Detail
            label="Payroll Setup Status"
            value={formatStatus(
              payrollSetupStatus,
            )}
          />

          {payrollPreference ===
            "direct_deposit" && (
            <>
              <Detail
                label="Account Holder Name"
                value="Not available"
              />

              <Detail
                label="Bank Name"
                value="Not available"
              />

              <Detail
                label="Account Number"
                value="Not available"
              />

              <Detail
                label="Routing Number"
                value="Not available"
              />

              <Detail
                label="Account Type"
                value="Not available"
              />

              <Detail
                label="Bank Verification"
                value="Not connected"
              />
            </>
          )}
        </dl>
      </section>

      {/* Company ID Photograph */}

      <section className={sectionClass}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className={headingClass}>
              Company ID Photograph
            </h2>

            <p className={descriptionClass}>
              Employee photograph for company
              identification purposes.
            </p>
          </div>

          <StatusBadge
            status={photographStatus}
          />
        </div>

        <div className="max-w-xs">
          <DocumentPlaceholder
            title="Employee Photograph"
            description="Photograph preview is not connected."
          />
        </div>
      </section>

      {/* Government Identity Verification */}

      <section className={sectionClass}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className={headingClass}>
              Government Identity Verification
            </h2>

            <p className={descriptionClass}>
              Employee identity verification
              and document review status.
            </p>
          </div>

          <StatusBadge
            status={identityVerificationStatus}
          />
        </div>

        <dl className="mb-6 grid gap-4 sm:grid-cols-2">
          <Detail
            label="Government ID Type"
            value="Not available"
          />

          <Detail
            label="Verification Status"
            value={formatStatus(
              identityVerificationStatus,
            )}
          />
        </dl>

        <div className="grid gap-4 sm:grid-cols-2">
          <DocumentPlaceholder
            title="Government ID — Front"
            description="Protected document review is not connected."
          />

          <DocumentPlaceholder
            title="Government ID — Back"
            description="Protected document review is not connected."
          />
        </div>
      </section>
    </div>
  );
}