import "server-only";

export function isAllowedOnboardingOrigin(
  request: Request,
): boolean {
  const origin = request.headers.get("origin");

  if (!origin) {
    return false;
  }

  const configuredUrl =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL;

  if (!configuredUrl) {
    return false;
  }

  try {
    const applicationUrl = new URL(configuredUrl);
    const requestOrigin = new URL(origin);

    if (
      !["http:", "https:"].includes(
        applicationUrl.protocol,
      )
    ) {
      return false;
    }

    if (
      process.env.NODE_ENV === "production" &&
      applicationUrl.protocol !== "https:"
    ) {
      return false;
    }

    return requestOrigin.origin === applicationUrl.origin;
  } catch {
    return false;
  }
}

export function isJsonRequest(
  request: Request,
): boolean {
  const contentType =
    request.headers.get("content-type") || "";

  return (
    contentType
      .split(";")[0]
      .trim()
      .toLowerCase() === "application/json"
  );
}

export function isValidEmployeeEmail(
  value: unknown,
): value is string {
  if (typeof value !== "string") {
    return false;
  }

  const email = value.trim();

  return (
    email.length > 0 &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

export function normalizeEmployeeEmail(
  email: string,
): string {
  return email.trim().toLowerCase();
}

export function isValidRequestBody(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}