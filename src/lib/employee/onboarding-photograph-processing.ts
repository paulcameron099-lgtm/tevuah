import "server-only";

import sharp from "sharp";

import {
  validateCompanyPhotograph,
  PhotographValidationError,
  PHOTOGRAPH_CONFIG,
} from "@/src/lib/employee/onboarding-photograph-validation";

export async function processCompanyPhotograph(
  file: unknown,
) {
  const validated =
    await validateCompanyPhotograph(file);

  try {
    const image = sharp(validated.buffer, {
      failOn: "error",
      limitInputPixels: 20_000_000,
      animated: false,
    });

    const metadata = await image.metadata();

    if (
      !metadata.width ||
      !metadata.height
    ) {
      throw new PhotographValidationError(
        "Unable to determine photograph dimensions.",
      );
    }

    if (
      metadata.width < 200 ||
      metadata.height < 200
    ) {
      throw new PhotographValidationError(
        "The photograph must be at least 200 by 200 pixels.",
      );
    }

    if ((metadata.pages ?? 1) > 1) {
      throw new PhotographValidationError(
        "Animated photographs are not supported.",
      );
    }

    const { data, info } = await image
      .rotate()
      .resize({
        width: 1200,
        height: 1200,
        fit: "inside",
        withoutEnlargement: true,
      })
      .flatten({
        background: "#ffffff",
      })
      .jpeg({
        quality: 85,
        mozjpeg: true,
      })
      .toBuffer({
        resolveWithObject: true,
      });

    if (
      data.length === 0 ||
      data.length > PHOTOGRAPH_CONFIG.maxFileSize
    ) {
      throw new PhotographValidationError(
        "The processed photograph exceeds the permitted size.",
      );
    }

    return {
      buffer: data,
      mimeType: "image/jpeg" as const,
      extension: "jpg" as const,
      size: data.length,
      width: info.width,
      height: info.height,
    };

  } catch (error) {
    if (error instanceof PhotographValidationError) {
      throw error;
    }

    throw new PhotographValidationError(
      "Unable to process the photograph. Please select a valid image.",
    );
  }
}