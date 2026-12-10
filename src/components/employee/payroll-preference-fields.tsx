"use client";

export type PayrollPreference =
  | "direct_deposit"
  | "check"
  | "other";

type PayrollPreferenceFieldsProps = {
  value: PayrollPreference | "";
  onChange: (value: PayrollPreference) => void;
  disabled?: boolean;
};

const PAYROLL_OPTIONS = [
  {
    value: "direct_deposit",
    label: "Direct Deposit",
    description: "Receive employment payments by bank transfer.",
  },
  {
    value: "check",
    label: "Check",
    description: "Receive payments by company-issued check.",
  },
  {
    value: "other",
    label: "Other Payment Arrangement",
    description: "Arrange an alternative payment method.",
  },
] as const;

export default function PayrollPreferenceFields({
  value,
  onChange,
  disabled = false,
}: PayrollPreferenceFieldsProps) {
  return (
    <section>
      <div className="mb-5 border-b border-[#b49a61]/30 pb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9b814b]">
          Section 02
        </p>

        <h2 className="mt-2 text-xl font-semibold text-[#153c30]">
          Payroll Information
        </h2>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Select your preferred employment payment method.
        </p>
      </div>

      <fieldset disabled={disabled} className="space-y-3">
        <legend className="sr-only">
          Payroll preference
        </legend>

        {PAYROLL_OPTIONS.map((option) => (
          <label
            key={option.value}
            className={`flex cursor-pointer items-start gap-4 rounded-xl border p-4 transition ${
              value === option.value
                ? "border-[#153c30] bg-[#153c30]/5"
                : "border-gray-200 bg-white hover:border-[#153c30]/40"
            }`}
          >
            <input
              type="radio"
              name="payrollPreference"
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              required
              className="mt-1 h-4 w-4 accent-[#153c30]"
            />

            <div>
              <p className="text-sm font-semibold text-[#153c30]">
                {option.label}
              </p>

              <p className="mt-1 text-xs leading-5 text-gray-500">
                {option.description}
              </p>
            </div>
          </label>
        ))}
      </fieldset>

      {value === "direct_deposit" && (
        <div className="mt-5 rounded-xl border border-[#b49a61]/30 bg-[#f4f2eb]/50 p-5">
          <h3 className="text-base font-semibold text-[#153c30]">
            Direct Deposit Setup
          </h3>

          <p className="mt-2 text-sm leading-6 text-gray-600">
            Your direct deposit arrangement requires
            protected payroll processing.
          </p>

          <div className="mt-4 divide-y divide-gray-200">
            {[
              "Account Holder's Name",
              "Bank Name",
              "Account Number",
              "Routing Number",
              "Account Type",
            ].map((field) => (
              <div
                key={field}
                className="flex items-center justify-between gap-3 py-3"
              >
                <span className="text-sm text-[#153c30]">
                  {field}
                </span>

                <span className="text-xs text-gray-500">
                  Setup pending
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {value === "check" && (
        <div className="mt-5 rounded-xl border border-gray-200 bg-gray-50 p-5">
          <h3 className="text-base font-semibold text-[#153c30]">
            Check Payment
          </h3>

          <p className="mt-2 text-sm leading-6 text-gray-600">
            The company will coordinate your check
            payment arrangements.
          </p>
        </div>
      )}

      {value === "other" && (
        <div className="mt-5 rounded-xl border border-gray-200 bg-gray-50 p-5">
          <h3 className="text-base font-semibold text-[#153c30]">
            Alternative Payment Arrangement
          </h3>

          <p className="mt-2 text-sm leading-6 text-gray-600">
            The company will contact you to coordinate
            an appropriate payment method.
          </p>
        </div>
      )}
    </section>
  );
}