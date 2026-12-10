
"use client";

import { useState } from "react";

/* =====================================================
   TYPES
===================================================== */

export type PhotographStatus =
  | "pending"
  | "submitted"
  | "approved"
  | "rejected";

type CompanyPhotographStatusProps = {
  status?: PhotographStatus;
};

/* =====================================================
   STATUS LABELS
===================================================== */

const STATUS_LABELS: Record<PhotographStatus, string> = {
  pending: "Pending",
  submitted: "Awaiting Review",
  approved: "Approved",
  rejected: "Requires Attention",
};

/* =====================================================
   STATUS COLOURS
===================================================== */

const STATUS_CLASSES: Record<PhotographStatus, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  submitted: "bg-blue-50 text-blue-700 border-blue-200",
  approved: "bg-green-50 text-green-700 border-green-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
};

/* =====================================================
   CONSTANTS
===================================================== */

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

/* =====================================================
   COMPANY PHOTOGRAPH STATUS
===================================================== */

export default function CompanyPhotographStatus({
  status: initialStatus = "pending",
}: CompanyPhotographStatusProps) {
  const [status, setStatus] =
    useState<PhotographStatus>(initialStatus);

  const [selectedFile, setSelectedFile] =
    useState<File | null>(null);

  const [uploading, setUploading] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  /* =====================================================
     HANDLE FILE SELECTION
  ===================================================== */

  function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0] ?? null;

    setError("");
    setSuccess("");

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      setSelectedFile(null);

      setError(
        "Please select a JPEG, PNG, or WebP photograph.",
      );

      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setSelectedFile(null);

      setError(
        "Your photograph must not exceed 5 MB.",
      );

      event.target.value = "";
      return;
    }

    setSelectedFile(file);
  }

  /* =====================================================
     HANDLE PHOTOGRAPH UPLOAD
  ===================================================== */

  async function handleUpload() {
    if (!selectedFile || uploading) {
      return;
    }

    setError("");
    setSuccess("");

    if (!ALLOWED_TYPES.includes(selectedFile.type)) {
      setError(
        "Only JPEG, PNG, and WebP photographs are allowed.",
      );

      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError(
        "Your photograph must not exceed 5 MB.",
      );

      return;
    }

    try {
      setUploading(true);

      const formData = new FormData();

      formData.append(
        "photograph",
        selectedFile,
      );

      const response = await fetch(
        "/api/employee/onboarding/photograph",
        {
          method: "POST",
          credentials: "same-origin",
          body: formData,
        },
      );

      const result = await response.json().catch(
        () => null,
      );

      /* EXPIRED ONBOARDING ACCESS */

      if (response.status === 401) {
        throw new Error(
          "Your onboarding access has expired. Please reopen your invitation email.",
        );
      }

      /* ALREADY SUBMITTED OR UNAVAILABLE */

      if (response.status === 409) {
        throw new Error(
          result?.message ||
            "A photograph has already been submitted.",
        );
      }

      if (response.status === 503) {
        throw new Error(
          result?.message ||
            "Photograph upload is currently unavailable.",
        );
      }

      /* GENERAL UPLOAD ERROR */

      if (
        !response.ok ||
        result?.success !== true
      ) {
        throw new Error(
          result?.message ||
            "Unable to upload your photograph. Please try again.",
        );
      }

      /* SUCCESSFUL UPLOAD */

      setStatus("submitted");

      setSelectedFile(null);

      setSuccess(
        "Your photograph has been uploaded successfully and is awaiting review.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to upload your photograph. Please try again.",
      );
    } finally {
      setUploading(false);
    }
  }

  /* =====================================================
     COMPONENT
  ===================================================== */

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">

      {/* =================================================
          HEADER
      ================================================= */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

        <div className="flex items-start gap-4">

          {/* PROFILE ICON */}

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f4f2eb]">

            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="h-6 w-6 text-[#153c30]"
              aria-hidden="true"
            >
              <circle cx="12" cy="8" r="3.5" />

              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 20c.8-3.5 3.2-5.5 7-5.5s6.2 2 7 5.5"
              />
            </svg>

          </div>

          {/* HEADING */}

          <div>
            <h3 className="text-base font-semibold text-[#153c30]">
              Company ID Photograph
            </h3>

            <p className="mt-1 text-sm leading-6 text-gray-500">
              Upload a recent photograph for your company
              identification purposes.
            </p>
          </div>

        </div>

        {/* STATUS BADGE */}

        <span
          className={`inline-flex w-fit items-center rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_CLASSES[status]}`}
        >
          {STATUS_LABELS[status]}
        </span>

      </div>

      {/* =================================================
          PHOTOGRAPH REQUIREMENTS
      ================================================= */}

      <div className="mt-6 rounded-lg border border-[#b49a61]/20 bg-[#f4f2eb]/40 p-4">

        <h4 className="text-sm font-semibold text-[#153c30]">
          Photograph Requirements
        </h4>

        <ul className="mt-3 space-y-2 text-sm leading-6 text-gray-600">

          <li className="flex items-start gap-2">
            <span className="text-[#9b814b]">•</span>
            Use a recent, clear colour photograph.
          </li>

          <li className="flex items-start gap-2">
            <span className="text-[#9b814b]">•</span>
            Use a plain, neutral background.
          </li>

          <li className="flex items-start gap-2">
            <span className="text-[#9b814b]">•</span>
            Your face should be clearly visible and front-facing.
          </li>

          <li className="flex items-start gap-2">
            <span className="text-[#9b814b]">•</span>
            Ensure adequate lighting and avoid filters or excessive editing.
          </li>

          <li className="flex items-start gap-2">
            <span className="text-[#9b814b]">•</span>
            Do not upload passport or government-issued ID photographs.
          </li>

        </ul>

        <div className="mt-4 border-t border-[#b49a61]/20 pt-3">

          <p className="text-xs leading-5 text-gray-500">
            Accepted formats: JPEG, PNG, and WebP.
            Maximum file size: 5 MB.
          </p>

        </div>

      </div>

      {/* =================================================
          UPLOAD CONTROL
      ================================================= */}

      {status !== "submitted" &&
        status !== "approved" && (
          <div className="mt-5 space-y-4">

            <label className="block">

              <span className="mb-2 block text-sm font-medium text-[#153c30]">
                Select Your Photograph
              </span>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={uploading}
                className="block w-full text-sm text-gray-600 file:mr-4 file:rounded-lg file:border-0 file:bg-[#153c30] file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-[#204b3c] disabled:opacity-50"
              />

            </label>

            {/* SELECTED FILE */}

            {selectedFile && (
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">

                <p className="break-all text-sm font-medium text-[#153c30]">
                  {selectedFile.name}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>

              </div>
            )}

            {/* UPLOAD BUTTON */}

            <button
              type="button"
              onClick={handleUpload}
              disabled={!selectedFile || uploading}
              aria-busy={uploading}
              className="rounded-lg bg-[#153c30] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#204b3c] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading
                ? "Uploading Photograph..."
                : "Upload Photograph"}
            </button>

          </div>
        )}

      {/* =================================================
          ERROR MESSAGE
      ================================================= */}

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* =================================================
          SUCCESS MESSAGE
      ================================================= */}

      {success && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
        >
          {success}
        </div>
      )}

      {/* =================================================
          SUBMITTED / APPROVED INFORMATION
      ================================================= */}

      {status === "submitted" && (
        <p className="mt-5 text-sm leading-6 text-gray-600">
          Your photograph has been received and is awaiting
          review by the Tevuah Reserve team.
        </p>
      )}

      {status === "approved" && (
        <p className="mt-5 text-sm leading-6 text-gray-600">
          Your company identification photograph has
          been approved.
        </p>
      )}

      {status === "rejected" && (
        <p className="mt-5 text-sm leading-6 text-gray-600">
          Your previous photograph requires attention.
          Please upload a replacement that meets the
          photograph requirements above.
        </p>
      )}

    </div>
  );
}
