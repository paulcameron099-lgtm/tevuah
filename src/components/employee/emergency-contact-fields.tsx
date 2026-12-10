"use client";

export type EmergencyContact = {
  fullName: string;
  relationship: string;
  phone: string;
  alternativePhone: string;
  email: string;
};

type EmergencyContactFieldsProps = {
  value: EmergencyContact;
  onChange: (value: EmergencyContact) => void;
  disabled?: boolean;
};

const INPUT_CLASS =
  "w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-[#153c30] focus:ring-1 focus:ring-[#153c30] disabled:opacity-50";

export const EMPTY_EMERGENCY_CONTACT: EmergencyContact = {
  fullName: "",
  relationship: "",
  phone: "",
  alternativePhone: "",
  email: "",
};

export default function EmergencyContactFields({
  value,
  onChange,
  disabled = false,
}: EmergencyContactFieldsProps) {
  function updateField(
    field: keyof EmergencyContact,
    fieldValue: string,
  ) {
    onChange({
      ...value,
      [field]: fieldValue,
    });
  }

  return (
    <section>
      <div className="mb-5 border-b border-[#b49a61]/30 pb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9b814b]">
          Section 05
        </p>

        <h2 className="mt-2 text-xl font-semibold text-[#153c30]">
          Emergency Contact
        </h2>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Provide the details of a person the company
          may contact in the event of an emergency.
          Please ensure you have their permission.
        </p>
      </div>

      <fieldset
        disabled={disabled}
        className="grid gap-5 sm:grid-cols-2"
      >
        <label className="block sm:col-span-2">
          <span className="mb-2 block text-sm font-medium text-[#153c30]">
            Full Name *
          </span>

          <input
            type="text"
            value={value.fullName}
            onChange={(event) =>
              updateField("fullName", event.target.value)
            }
            placeholder="Enter emergency contact's full name"
            maxLength={150}
            required
            className={INPUT_CLASS}
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="mb-2 block text-sm font-medium text-[#153c30]">
            Relationship *
          </span>

          <select
            value={value.relationship}
            onChange={(event) =>
              updateField("relationship", event.target.value)
            }
            required
            className={INPUT_CLASS}
          >
            <option value="">Select relationship</option>
            <option value="spouse">Spouse</option>
            <option value="partner">Partner</option>
            <option value="parent">Parent</option>
            <option value="sibling">Sibling</option>
            <option value="child">Child</option>
            <option value="relative">Relative</option>
            <option value="friend">Friend</option>
            <option value="guardian">Guardian</option>
            <option value="other">Other</option>
          </select>
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-[#153c30]">
            Primary Telephone *
          </span>

          <input
            type="tel"
            value={value.phone}
            onChange={(event) =>
              updateField("phone", event.target.value)
            }
            placeholder="+1 000 000 0000"
            maxLength={40}
            required
            className={INPUT_CLASS}
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-[#153c30]">
            Alternative Telephone
          </span>

          <input
            type="tel"
            value={value.alternativePhone}
            onChange={(event) =>
              updateField(
                "alternativePhone",
                event.target.value,
              )
            }
            placeholder="Optional"
            maxLength={40}
            className={INPUT_CLASS}
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="mb-2 block text-sm font-medium text-[#153c30]">
            Email Address
          </span>

          <input
            type="email"
            value={value.email}
            onChange={(event) =>
              updateField("email", event.target.value)
            }
            placeholder="Optional"
            maxLength={254}
            className={INPUT_CLASS}
          />
        </label>
      </fieldset>

      <p className="mt-4 text-xs leading-6 text-gray-500">
        Emergency contact information will be used
        for legitimate employment-related emergency
        purposes.
      </p>
    </section>
  );
}