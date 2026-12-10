import "server-only";

export const PHOTOGRAPH_CONFIG = {
  bucket: "staff-onboarding-photographs",

  maxFileSize: 5 * 1024 * 1024,

  allowedMimeTypes: [
    "image/jpeg",
    "image/png",
    "image/webp",
  ],
} as const;

export type PhotographMimeType =
  (typeof PHOTOGRAPH_CONFIG.allowedMimeTypes)[number];

export class PhotographValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PhotographValidationError";
  }
}

function detectImageType(
  buffer: Buffer,
): PhotographMimeType | null {
  // JPEG
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }

  // PNG
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([
        0x89, 0x50, 0x4e, 0x47,
        0x0d, 0x0a, 0x1a, 0x0a,
      ]),
    )
  ) {
    return "image/png";
  }

  // WebP
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

export async function validateCompanyPhotograph(
  file: unknown,
) {
  if (!(file instanceof File)) {
    throw new PhotographValidationError(
      "Select a company profile photograph.",
    );
  }

  if (file.size === 0) {
    throw new PhotographValidationError(
      "The selected photograph is empty.",
    );
  }

  if (file.size > PHOTOGRAPH_CONFIG.maxFileSize) {
    throw new PhotographValidationError(
      "The photograph must not exceed 5 MB.",
    );
  }

  const buffer = Buffer.from(
    await file.arrayBuffer(),
  );

  const mimeType = detectImageType(buffer);

  if (!mimeType) {
    throw new PhotographValidationError(
      "Only JPEG, PNG and WebP photographs are supported.",
    );
  }

  if (file.type !== mimeType) {
    throw new PhotographValidationError(
      "The photograph format does not match its file type.",
    );
  }

  const extension =
    mimeType === "image/jpeg"
      ? "jpg"
      : mimeType === "image/png"
        ? "png"
        : "webp";

  return {
    buffer,
    mimeType,
    extension,
    size: buffer.length,
  };
}