import "server-only";

export default function OnboardingExpired() {
  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center dark:border-amber-900 dark:bg-amber-950/30">
      <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900">
        <svg
          className="h-8 w-8 text-amber-700 dark:text-amber-300"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 7v5l3 2"
          />
        </svg>
      </div>

      <h2 className="text-2xl font-semibold text-amber-950 dark:text-amber-100">
        Your onboarding link has expired
      </h2>

      <p className="mt-4 text-sm leading-7 text-amber-900 dark:text-amber-300">
        Employee onboarding links are valid for
        one hour only.
      </p>

      <p className="mt-3 text-sm leading-7 text-amber-900 dark:text-amber-300">
        Please contact Tevuah Reserve to request
        a new onboarding link.
      </p>

      <div className="mt-6 border-t border-amber-200 pt-5 dark:border-amber-800">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-800 dark:text-amber-400">
          Tevuah Reserve
        </p>

        <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
          Employee Services
        </p>
      </div>
    </section>
  );
}