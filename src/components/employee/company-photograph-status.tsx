type CompanyPhotographStatusProps = {
  status?:
    | "pending"
    | "submitted"
    | "approved"
    | "rejected";
};

const STATUS_LABELS = {
  pending: "Pending",
  submitted: "Awaiting Review",
  approved: "Approved",
  rejected: "Requires Attention",
};

const STATUS_CLASSES = {
  pending: "bg-amber-50 text-amber-700",
  submitted: "bg-blue-50 text-blue-700",
  approved: "bg-green-50 text-green-700",
  rejected: "bg-red-50 text-red-700",
};

export default function CompanyPhotographStatus({
  status = "pending",
}: CompanyPhotographStatusProps) {
  return (
    <div className="rounded-xl border border-[#b49a61]/40 bg-[#f4f2eb]/40 p-6">

      <div className="flex flex-wrap items-center justify-between gap-3">

        <h3 className="font-semibold text-[#153c30]">
          Company Profile Photograph
        </h3>

        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_CLASSES[status]}`}
        >
          {STATUS_LABELS[status]}
        </span>

      </div>

      <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center">

        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="mb-4 h-12 w-12 text-[#153c30]"
          aria-hidden="true"
        >
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="3"
          />

          <circle cx="12" cy="9" r="3" />

          <path d="M6 19v-2a6 6 0 0 1 12 0v2" />
        </svg>

        <p className="text-sm font-semibold text-[#153c30]">
          Employee Photograph
        </p>

        <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
          A recent professional headshot intended
          for your company identification card.
        </p>

        <p className="mt-4 text-xs leading-6 text-gray-500">
          The company will provide instructions for
          submitting your photograph through an
          authorized process.
        </p>

      </div>

      {/* PHOTOGRAPH REQUIREMENTS */}

      <div className="mt-5 rounded-lg border border-[#b49a61]/20 bg-white p-5">

        <h4 className="text-sm font-semibold text-[#153c30]">
          Photograph Requirements
        </h4>

        <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-6 text-gray-600">
          <li>Recent colour photograph.</li>
          <li>Plain, neutral background.</li>
          <li>Face clearly visible and facing forward.</li>
          <li>Good lighting without heavy shadows.</li>
          <li>No filters or excessive editing.</li>
          <li>JPEG, PNG or WebP format.</li>
          <li>Maximum file size of 5 MB.</li>
        </ul>

        <p className="mt-4 text-xs leading-6 text-gray-500">
          This photograph is for company identification
          purposes only. Do not provide a photograph of
          your passport or government-issued identity
          document in this section.
        </p>

      </div>

    </div>
  );
}