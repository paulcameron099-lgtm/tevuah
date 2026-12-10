
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

import { authorizeEmployeeOnboarding } from "@/src/lib/employee/onboarding-authorization";
import { getEmployeeOnboardingFeatures } from "@/src/lib/employee/onboarding-features";
import { createAdminClient } from "@/src/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "staff-onboarding-photographs";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

type AllowedImageType = keyof typeof ALLOWED_TYPES;

function isAllowedImage(
  bytes: Uint8Array,
  mimeType: string,
): mimeType is AllowedImageType {
  if (mimeType === "image/jpeg") {
    return (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  }

  if (mimeType === "image/png") {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  if (mimeType === "image/webp") {
    return (
      bytes.length >= 12 &&
      String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
    );
  }

  return false;
}

export async function POST(request: Request) {
  try {
    const features = getEmployeeOnboardingFeatures();

    if (!features.photographUploadEnabled) {
      return NextResponse.json(
        {
          success: false,
          message: "Photograph upload is currently unavailable.",
        },
        { status: 503 },
      );
    }

    const authorized = await authorizeEmployeeOnboarding();

    if (!authorized) {
      return NextResponse.json(
        {
          success: false,
          message: "Your onboarding access has expired. Please reopen your invitation email.",
        },
        { status: 401 },
      );
    }

    const formData = await request.formData();
    const photograph = formData.get("photograph");

    if (!(photograph instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          message: "Please select a photograph to upload.",
        },
        { status: 400 },
      );
    }

    if (photograph.size === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "The selected photograph is empty.",
        },
        { status: 400 },
      );
    }

    if (photograph.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          message: "The photograph must not exceed 5 MB.",
        },
        { status: 400 },
      );
    }

    if (
      !Object.prototype.hasOwnProperty.call(
        ALLOWED_TYPES,
        photograph.type,
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Only JPEG, PNG, and WebP photographs are allowed.",
        },
        { status: 400 },
      );
    }

    const bytes = new Uint8Array(
      await photograph.arrayBuffer(),
    );

    if (!isAllowedImage(bytes, photograph.type)) {
      return NextResponse.json(
        {
          success: false,
          message: "The selected file does not match its image format.",
        },
        { status: 400 },
      );
    }

    const onboarding = authorized.record.onboarding;
    const onboardingId = authorized.session.onboarding_id;

    const existingPath = onboarding.photograph_storage_path;
    const existingStatus = onboarding.photograph_status;

    if (
      existingPath &&
      existingStatus !== "rejected"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "A photograph has already been submitted.",
        },
        { status: 409 },
      );
    }

    if (
      existingStatus === "submitted" ||
      existingStatus === "approved"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Your photograph is already awaiting review or has been approved.",
        },
        { status: 409 },
      );
    }

    const extension = ALLOWED_TYPES[photograph.type];
    const storagePath =
      `${onboardingId}/${randomUUID()}.${extension}`;

    const supabase = createAdminClient();

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(storagePath, bytes, {
        contentType: photograph.type,
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      throw new Error("Unable to upload the photograph.");
    }

    const { data: updatedRecord, error: updateError } =
      await supabase
        .from("staff_onboarding")
        .update({
          photograph_storage_path: storagePath,
          photograph_status: "submitted",
        })
        .eq("id", onboardingId)
        .select("id")
        .maybeSingle();

    if (updateError || !updatedRecord) {
      await supabase.storage
        .from(BUCKET)
        .remove([storagePath]);

      throw new Error(
        "The photograph was uploaded but its onboarding record could not be updated.",
      );
    }

    // Remove the previous rejected photograph only when
    // it belongs to this same onboarding record.
    if (
      existingPath &&
      existingPath !== storagePath &&
      existingPath.startsWith(`${onboardingId}/`)
    ) {
      await supabase.storage
        .from(BUCKET)
        .remove([existingPath]);
    }

    return NextResponse.json({
      success: true,
      message: "Your photograph has been uploaded successfully.",
      data: {
        photographStatus: "submitted",
      },
    });
  } catch (error) {
    console.error(
      "Employee photograph upload error:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Unable to upload your photograph. Please try again.",
      },
      { status: 500 },
    );
  }
}
