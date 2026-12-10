
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type EmployeeOnboardingAccessProps = {
  token: string;
};

type ApiResponse = {
  success?: boolean;
  message?: string;
  data?: {
    verificationId?: string;
    expiresAt?: string;
  };
};

const INPUT_CLASS =
  "w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700 outline-none focus:border-[#153c30] focus:ring-1 focus:ring-[#153c30]";

export default function EmployeeOnboardingAccess({
  token,
}: EmployeeOnboardingAccessProps) {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [verificationId, setVerificationId] = useState("");

  const [step, setStep] = useState<"email" | "code">("email");

  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");

  /* ================================================
     REQUEST EMAIL VERIFICATION CODE
  ================================================ */

  async function requestVerificationCode(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (loading || !token) return;

    setError("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError("Please enter your registered employee email.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        "/api/employee/onboarding/request-code",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: normalizedEmail,
            token,
          }),
        },
      );

      const result = (await response.json().catch(
        () => null,
      )) as ApiResponse | null;

      if (
        !response.ok ||
        result?.success !== true ||
        typeof result.data?.verificationId !== "string"
      ) {
        throw new Error(
          result?.message ||
            "Unable to send your verification code. Please try again.",
        );
      }

      setEmail(normalizedEmail);
      setVerificationId(result.data.verificationId);
      setVerificationCode("");
      setStep("code");

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send your verification code.",
      );
    } finally {
      setLoading(false);
    }
  }

  /* ================================================
     VERIFY EMAIL CODE
  ================================================ */

  async function verifyEmployeeEmail(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (loading || !verificationId || !token) return;

    setError("");

    if (!/^\d{6}$/.test(verificationCode)) {
      setError("Please enter the six-digit verification code.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        "/api/employee/onboarding/verify-code",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            token,
            verificationId,
            code: verificationCode,
          }),
        },
      );

      const result = (await response.json().catch(
        () => null,
      )) as ApiResponse | null;

      if (!response.ok || result?.success !== true) {
        throw new Error(
          result?.message ||
            "Verification failed. Please check your code and try again.",
        );
      }

      /*
       * The verification endpoint has now established
       * the temporary HTTP-only onboarding session.
       *
       * Refresh the server page so it can read that
       * session and display the existing onboarding form.
       */

      setVerified(true);
      router.refresh();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to verify your email address.",
      );
    } finally {
      setLoading(false);
    }
  }

  /* ================================================
     RENDER
  ================================================ */

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-[#b49a61]/20 bg-white p-7 shadow-sm sm:p-10">

      <div className="mb-7 text-center">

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
              x="3"
              y="5"
              width="18"
              height="14"
              rx="2"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m3 7 9 6 9-6"
            />
          </svg>
        </div>

        <h2 className="text-xl font-semibold text-[#153c30]">
          {verified
            ? "Email Successfully Verified"
            : step === "email"
              ? "Verify Your Employee Email"
              : "Enter Your Verification Code"}
        </h2>

        <p className="mt-3 text-sm leading-6 text-gray-500">
          {verified
            ? "Your temporary onboarding access has been established. Loading your onboarding form..."
            : step === "email"
              ? "Enter the email address associated with your employee invitation. We will send you a verification code."
              : `A six-digit verification code has been sent to ${email}. Enter it below to continue.`}
        </p>

      </div>

      {verified ? (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-4 text-center text-sm text-green-800"
        >
          Verification successful. Please wait while your onboarding form loads.
        </div>
      ) : step === "email" ? (

        <form
          onSubmit={requestVerificationCode}
          className="space-y-5"
        >

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-[#153c30]">
              Registered Employee Email
            </span>

            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your registered email"
              className={INPUT_CLASS}
              disabled={loading}
            />
          </label>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !email.trim()}
            className="w-full rounded-lg bg-[#153c30] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#204b3c] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "Sending Verification Code..."
              : "Send Verification Code"}
          </button>

        </form>

      ) : (

        <form
          onSubmit={verifyEmployeeEmail}
          className="space-y-5"
        >

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-[#153c30]">
              Six-Digit Verification Code
            </span>

            <input
              type="text"
              name="verificationCode"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={verificationCode}
              onChange={(event) =>
                setVerificationCode(
                  event.target.value.replace(/\D/g, "").slice(0, 6),
                )
              }
              placeholder="000000"
              className={`${INPUT_CLASS} text-center text-xl font-semibold tracking-[0.4em]`}
              disabled={loading}
            />
          </label>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || verificationCode.length !== 6}
            className="w-full rounded-lg bg-[#153c30] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#204b3c] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "Verifying Email..."
              : "Verify and Continue"}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setError("");
              setVerificationCode("");
              setVerificationId("");
              setStep("email");
            }}
            className="w-full py-2 text-sm font-medium text-[#153c30] underline underline-offset-4 disabled:opacity-50"
          >
            Change Email Address
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setError("");
              setVerificationCode("");
              setVerificationId("");
              setStep("email");
            }}
            className="w-full text-xs text-gray-500 underline underline-offset-4 disabled:opacity-50"
          >
            Request another verification code
          </button>

        </form>
      )}

    </div>
  );
}
