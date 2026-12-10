import "server-only";

import {
  isAllowedOnboardingOrigin,
  isJsonRequest,
  isValidEmployeeEmail,
  isValidRequestBody,
} from "@/src/lib/employee/onboarding-request";

import {
  readOnboardingJson,
  OnboardingRequestError,
} from "@/src/lib/employee/onboarding-body";

import {
  onboardingError,
  onboardingUnexpectedError,
} from "@/src/lib/employee/onboarding-response";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    if (!isAllowedOnboardingOrigin(request)) {
      return onboardingError(
        "Request origin is not permitted.",
        403,
      );
    }

    if (!isJsonRequest(request)) {
      return onboardingError(
        "Unsupported request content type.",
        415,
      );
    }

    const body = await readOnboardingJson(request);

    if (!isValidRequestBody(body)) {
      return onboardingError(
        "Invalid request body.",
        400,
      );
    }

    const allowedFields = new Set(["email"]);

    if (
      Object.keys(body).some(
        (key) => !allowedFields.has(key),
      )
    ) {
      return onboardingError(
        "Unsupported request information.",
        400,
      );
    }

    if (!isValidEmployeeEmail(body.email)) {
      return onboardingError(
        "Please enter a valid email address.",
        400,
      );
    }

    return onboardingError(
      "Employee verification is not yet available.",
      503,
    );
  } catch (error) {
    if (error instanceof OnboardingRequestError) {
      return onboardingError(
        error.message,
        error.status,
      );
    }

    return onboardingUnexpectedError();
  }
}