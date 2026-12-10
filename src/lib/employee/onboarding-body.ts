import "server-only";

const MAX_REQUEST_BYTES = 4096;

export class OnboardingRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "OnboardingRequestError";
  }
}

export async function readOnboardingJson(
  request: Request,
): Promise<unknown> {
  const contentLength = request.headers.get(
    "content-length",
  );

  if (contentLength !== null) {
    const length = Number(contentLength);

    if (!Number.isSafeInteger(length) || length < 0) {
      throw new OnboardingRequestError(
        "Invalid request length.",
        400,
      );
    }

    if (length > MAX_REQUEST_BYTES) {
      throw new OnboardingRequestError(
        "Request is too large.",
        413,
      );
    }
  }

  if (!request.body) {
    throw new OnboardingRequestError(
      "Request body is required.",
      400,
    );
  }

  const reader = request.body.getReader();

  const decoder = new TextDecoder("utf-8", {
    fatal: true,
  });

  let totalBytes = 0;
  let content = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      totalBytes += value.byteLength;

      if (totalBytes > MAX_REQUEST_BYTES) {
        await reader.cancel().catch(() => undefined);

        throw new OnboardingRequestError(
          "Request is too large.",
          413,
        );
      }

      content += decoder.decode(value, {
        stream: true,
      });
    }

    content += decoder.decode();

    return JSON.parse(content);
  } catch (error) {
    if (error instanceof OnboardingRequestError) {
      throw error;
    }

    throw new OnboardingRequestError(
      "Invalid request body.",
      400,
    );
  } finally {
    reader.releaseLock();
  }
}