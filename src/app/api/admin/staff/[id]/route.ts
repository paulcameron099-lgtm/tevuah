
import { NextResponse } from "next/server";

import { getCurrentUser } from "@/src/lib/auth/get-current-user";
import { createAdminClient } from "@/src/lib/supabase/admin";

import { sendApplicationMail } from "@/src/lib/email/application-mailer";
import {
  hasAcceptedEmploymentOffer,
} from "@/src/lib/employee/onboarding";

import {
  generateInvitationToken,
  hashInvitationToken,
  getInvitationExpiry,
} from "@/src/lib/employee/onboarding-auth";

import {
  buildStaffRecruitmentEmail,
  type StaffEmailApplicant,
  type StaffEmailType,
  type StaffEmailMessage,
  type InterviewOption,
} from "@/src/lib/email/staff-recruitment-email";
import {
  getEmployeeOnboardingFeatures,
} from "@/src/lib/employee/onboarding-features";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Context = {
  params: Promise<{ id: string }>;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const EMAIL_TYPES: StaffEmailType[] = [
  "application_received",
  "interview_invitation",
  "interview_confirmation",
  "interview_reminder",
  "employment_offer",
  "welcome_onboarding",
  "payroll_id_onboarding",
];

const STATUS_BY_EMAIL: Partial<Record<StaffEmailType, string>> = {
  application_received: "application_acknowledged",
  interview_invitation: "interview_invited",
  interview_confirmation: "interview_scheduled",
  interview_reminder: "reminder_sent",
};

function stringValue(value: unknown, maxLength: number) {
  if (value == null || value === "") return null;

  if (typeof value !== "string") {
    throw new Error("Expected a text value.");
  }

  const trimmed = value.trim();

  if (trimmed.length > maxLength) {
    throw new Error(`Value exceeds ${maxLength} characters.`);
  }

  return trimmed || null;
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const parsed = new Date(`${value}T12:00:00Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function validTime(value: string) {
  const match = /^(\d{2}):(\d{2})(?::00)?$/.exec(value);

  return (
    !!match &&
    Number(match[1]) <= 23 &&
    Number(match[2]) <= 59
  );
}

function parseOptions(value: unknown): InterviewOption[] {
  if (!Array.isArray(value) || value.length > 3) {
    throw new Error("Provide up to three interview options.");
  }

  return value.map((item) => {
    if (
      !item ||
      typeof item !== "object" ||
      Array.isArray(item)
    ) {
      throw new Error("Invalid interview option.");
    }

    const date = stringValue(item.date, 10) ?? "";
    const time = stringValue(item.time, 8) ?? "";
    const timezone = stringValue(item.timezone, 100) ?? "";

    if (date && !validDate(date)) {
      throw new Error("Invalid interview option date.");
    }

    if (time && !validTime(time)) {
      throw new Error("Invalid interview option time.");
    }

    return { date, time, timezone };
  });
}

async function authorize() {
  const user = await getCurrentUser();

  if (!user) {
    return { error: "Authentication required.", status: 401 };
  }

  if (
    user.role !== "admin" &&
    user.role !== "super_admin"
  ) {
    return { error: "Permission denied.", status: 403 };
  }

  return null;
}

async function getApplicantId(context: Context) {
  const { id } = await context.params;
  return UUID_PATTERN.test(id) ? id : null;
}

export async function PATCH(
  request: Request,
  context: Context,
) {
  try {
    const authError = await authorize();

    if (authError) {
      return NextResponse.json(
        { error: authError.error },
        { status: authError.status },
      );
    }

    const id = await getApplicantId(context);

    if (!id) {
      return NextResponse.json(
        { error: "Invalid applicant ID." },
        { status: 400 },
      );
    }

    const body = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    const updates: Record<string, unknown> = {};

    if ("offerAccepted" in body) {
      if (typeof body.offerAccepted !== "boolean") {
        throw new Error("Invalid offer acceptance value.");
      }

      if (body.offerAccepted) {
        const adminCheck = createAdminClient();

        const { data: sentOffer } = await adminCheck
          .from("staff_recruitment_email_logs")
          .select("id")
          .eq("applicant_id", id)
          .eq("email_type", "employment_offer")
          .eq("delivery_status", "sent")
          .limit(1)
          .maybeSingle();

        if (!sentOffer) {
          throw new Error(
            "Send the employment offer before recording acceptance.",
          );
        }
      }

      updates.offer_accepted_at = body.offerAccepted
        ? new Date().toISOString()
        : null;
    }

    if ("interviewOptions" in body) {
      updates.interview_options = parseOptions(
        body.interviewOptions,
      );
    }

    const fields = [
      ["interviewDate", "interview_date", 10],
      ["interviewTime", "interview_time", 8],
      ["interviewTimezone", "interview_timezone", 100],
      ["meetingUrl", "meeting_url", 2000],
      ["meetingId", "meeting_id", 150],
      ["meetingPasscode", "meeting_passcode", 150],
      ["offerStartDate", "offer_start_date", 10],
      ["offerDepartment", "offer_department", 200],
      ["offerEmploymentType", "offer_employment_type", 100],
      ["offerWorkingArrangement", "offer_working_arrangement", 200],
      ["offerCompensation", "offer_compensation", 200],
    ] as const;

    for (const [inputKey, column, maxLength] of fields) {
      if (inputKey in body) {
        updates[column] = stringValue(
          body[inputKey],
          maxLength,
        );
      }
    }

    if (
      updates.interview_date &&
      !validDate(updates.interview_date as string)
    ) {
      throw new Error("Invalid interview date.");
    }

    if (
      updates.interview_time &&
      !validTime(updates.interview_time as string)
    ) {
      throw new Error("Invalid interview time.");
    }

    if (
      updates.offer_start_date &&
      !validDate(updates.offer_start_date as string)
    ) {
      throw new Error("Invalid offer start date.");
    }

    if (updates.meeting_url) {
      let parsed: URL;

      try {
        parsed = new URL(updates.meeting_url as string);
      } catch {
        throw new Error("Invalid Zoom meeting link.");
      }

      if (parsed.protocol !== "https:") {
        throw new Error("Meeting link must use HTTPS.");
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No changes provided." },
        { status: 400 },
      );
    }

    updates.updated_at = new Date().toISOString();

    const admin = createAdminClient();

    const { data, error } = await admin
      .from("staff_applicants")
      .update(updates)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("[STAFF PATCH]", error);

      return NextResponse.json(
        { error: "Unable to save staff details." },
        { status: 500 },
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Applicant not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      applicant: data,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Invalid interview details.",
      },
      { status: 400 },
    );
  }
}

export async function POST(
  request: Request,
  context: Context,
) {
  try {
    const authError = await authorize();

    if (authError) {
      return NextResponse.json(
        { error: authError.error },
        { status: authError.status },
      );
    }

    const id = await getApplicantId(context);

    if (!id) {
      return NextResponse.json(
        { error: "Invalid applicant ID." },
        { status: 400 },
      );
    }

  let emailType: unknown;
  let interviewHtmlFile: File | null = null;

  if (request.headers.get("content-type")?.includes("multipart/form-data")) {
    const formData = await request.formData();

    emailType = formData.get("emailType");

    const uploadedFile = formData.get("file");

    if (uploadedFile instanceof File) {
      interviewHtmlFile = uploadedFile;
    }
  } else {
    const body = await request.json().catch(() => null);
    emailType = body?.emailType;
  }

    if (
      typeof emailType !== "string" ||
      !EMAIL_TYPES.includes(emailType as StaffEmailType)
    ) {
      return NextResponse.json(
        { error: "Invalid recruitment email type." },
        { status: 400 },
      );
    }

    const type = emailType as StaffEmailType;

    let onboardingUrl: string | undefined;
    let onboardingIdForInvitation: string | null = null;

    let previousInvitationState: {
      onboarding_status: string;
      invitation_token_hash: string | null;
      invitation_expires_at: string | null;
      invitation_sent_at: string | null;
    } | null = null;

    if (type === "payroll_id_onboarding") {
      const features = getEmployeeOnboardingFeatures();

      if (
        !features.invitationAccessEnabled ||
        !features.submissionEnabled
      ) {
        return NextResponse.json(
          {
            error:
              "Employee onboarding invitations are currently unavailable.",
          },
          { status: 503 },
        );
      }
    }

    const admin = createAdminClient();

    const { data: applicant, error: applicantError } =
      await admin
        .from("staff_applicants")
        .select("*")
        .eq("id", id)
        .maybeSingle();

    if (applicantError) {
      console.error("[STAFF EMAIL LOOKUP]", applicantError);

      return NextResponse.json(
        { error: "Unable to load applicant." },
        { status: 500 },
      );
    }

    if (!applicant) {
      return NextResponse.json(
        { error: "Applicant not found." },
        { status: 404 },
      );
    }

    /*
     * Prepare a temporary invitation for the limited-scope onboarding flow.
     * This does not create an employee login or permanent employee account.
     */
    if (type === "payroll_id_onboarding") {
      if (!hasAcceptedEmploymentOffer(applicant)) {
        return NextResponse.json(
          {
            error:
              "The applicant must accept the employment offer before onboarding.",
          },
          { status: 400 },
        );
      }

      if (applicant.recruitment_status === "not_selected") {
        return NextResponse.json(
          { error: "Onboarding is unavailable for this applicant." },
          { status: 409 },
        );
      }

      const {
        data: existingOnboarding,
        error: onboardingLookupError,
      } = await admin
        .from("staff_onboarding")
        .select(
  "id, onboarding_status, submitted_at, invitation_used_at, invitation_token_hash, invitation_expires_at, invitation_sent_at"
)
        .eq("applicant_id", id)
        .maybeSingle();

      if (onboardingLookupError) {
        console.error(
          "[STAFF ONBOARDING LOOKUP]",
          onboardingLookupError,
        );

        return NextResponse.json(
          {
            error:
              "Unable to retrieve the employee onboarding record.",
          },
          { status: 500 },
        );
      }

      if (
        existingOnboarding &&
        (
          existingOnboarding.onboarding_status === "submitted" ||
          existingOnboarding.onboarding_status === "completed" ||
          existingOnboarding.submitted_at ||
          existingOnboarding.invitation_used_at
        )
      ) {
        return NextResponse.json(
          {
            error:
              "This employee has already submitted or completed onboarding.",
          },
          { status: 409 },
        );
      }

     if (
  existingOnboarding &&
  ![
    "not_started",
    "invitation_sent",
    "in_progress",
  ].includes(existingOnboarding.onboarding_status)
) {
        return NextResponse.json(
          {
            error:
              "This onboarding record is already in progress and cannot be re-invited.",
          },
          { status: 409 },
        );
      }

      let onboardingId = existingOnboarding?.id;

      if (!onboardingId) {
        const {
          data: createdOnboarding,
          error: createError,
        } = await admin
          .from("staff_onboarding")
          .insert({
            applicant_id: id,
            onboarding_status: "not_started",
            identity_verification_status: "pending",
            notification_status: "pending",
            updated_at: new Date().toISOString(),
          })
          .select("id")
          .single();

        if (createError || !createdOnboarding) {
          console.error(
            "[STAFF ONBOARDING CREATE]",
            createError,
          );

          return NextResponse.json(
            {
              error:
                "Unable to prepare the employee onboarding record.",
            },
            {
              status: createError?.code === "23505" ? 409 : 500,
            },
          );
        }

        onboardingId = createdOnboarding.id;
      }

      if (existingOnboarding) {
        previousInvitationState = {
          onboarding_status: existingOnboarding.onboarding_status,
          invitation_token_hash:
            existingOnboarding.invitation_token_hash,
          invitation_expires_at:
            existingOnboarding.invitation_expires_at,
          invitation_sent_at:
            existingOnboarding.invitation_sent_at,
        };
      }

      const invitationToken = generateInvitationToken();
      const invitationExpiry = getInvitationExpiry();
      const invitationSentAt = new Date().toISOString();

      const {
        data: updatedInvitation,
        error: invitationUpdateError,
      } = await admin
        .from("staff_onboarding")
        .update({
          invitation_token_hash:
            hashInvitationToken(invitationToken),
          invitation_expires_at: invitationExpiry,
          invitation_sent_at: invitationSentAt,
          onboarding_status: "invitation_sent",
          updated_at: invitationSentAt,
        })
        .eq("id", onboardingId)
        .in("onboarding_status", [
          "not_started",
          "invitation_sent",
          "in_progress",
        ])
        .is("submitted_at", null)
        .is("invitation_used_at", null)
        .select("id")
        .maybeSingle();

      if (invitationUpdateError || !updatedInvitation) {
        console.error(
          "[STAFF ONBOARDING INVITATION UPDATE]",
          invitationUpdateError,
        );

        return NextResponse.json(
          {
            error:
              "Unable to prepare the secure employee invitation.",
          },
          { status: 500 },
        );
      }

      onboardingIdForInvitation = onboardingId;
const appUrl = process.env.APP_URL?.trim();

if (!appUrl) {
  throw new Error("APP_URL is not configured.");
}

const productionUrl = new URL(appUrl);

if (
  process.env.NODE_ENV === "production" &&
  productionUrl.origin !== "https://tevuahreserve.com"
) {
  throw new Error(
    "APP_URL must be https://tevuahreserve.com in production.",
  );
}

if (
  process.env.NODE_ENV !== "production" &&
  productionUrl.hostname !== "localhost"
) {
  throw new Error(
    "APP_URL must point to localhost during local development.",
  );
}

const invitationUrl = new URL(
  "/employee/onboarding",
  productionUrl.origin,
);

invitationUrl.searchParams.set("token", invitationToken);
onboardingUrl = invitationUrl.toString();
    }

    if (
      type === "welcome_onboarding" &&
      !applicant.offer_accepted_at
    ) {
      return NextResponse.json(
        {
          error:
            "Record the applicant's offer acceptance before onboarding.",
        },
        { status: 400 },
      );
    }

    // Google Meet instructions are stored in Supabase Storage.
    // The email will contain a button linking to the hosted HTML file.
    let googleMeetInstructionsUrl: string | undefined;

    let attachments: {
      filename: string;
      content: Buffer;
      contentType: string;
    }[] = [];

    if (
      type === "interview_confirmation" ||
      type === "interview_reminder"
    ) {
      if (!interviewHtmlFile) {
        return NextResponse.json(
          {
            error:
              "Upload the Google Meet HTML instructions file before sending.",
          },
          { status: 400 },
        );
      }

      if (
        !interviewHtmlFile.name
          .toLowerCase()
          .endsWith(".html")
      ) {
        return NextResponse.json(
          {
            error:
              "The Google Meet instructions file must be an HTML file.",
          },
          { status: 400 },
        );
      }

      if (interviewHtmlFile.size === 0) {
        return NextResponse.json(
          {
            error: "The Google Meet HTML file is empty.",
          },
          { status: 400 },
        );
      }

      if (interviewHtmlFile.size > 10 * 1024 * 1024) {
        return NextResponse.json(
          {
            error:
              "The Google Meet HTML file exceeds the 10 MB limit.",
          },
          { status: 400 },
        );
      }

      const storage = admin.storage.from("staff-handbooks");

      const filePath =
        `interview-instructions/${id}/` +
        `${Date.now()}-google-meet-instructions.html`;

      const fileBuffer = Buffer.from(
        await interviewHtmlFile.arrayBuffer(),
      );

      const { error: uploadError } = await storage.upload(
        filePath,
        fileBuffer,
        {
          contentType: "text/html",
          upsert: false,
        },
      );

     if (uploadError) {
  console.error("[GOOGLE MEET INSTRUCTIONS UPLOAD]", {
    name: uploadError.name,
    message: uploadError.message,
    status: uploadError.status,
    statusCode: uploadError.statusCode,
    filePath,
    fileSize: fileBuffer.length,
    contentType: "text/html",
  });

  throw new Error(
    `Supabase upload failed: ${uploadError.message}`,
  );
}

      const {
        data: signedUrlData,
        error: signedUrlError,
      } = await storage.createSignedUrl(
        filePath,
        60 * 60 * 24 * 7,
      );

      if (
        signedUrlError ||
        !signedUrlData?.signedUrl
      ) {
        console.error(
          "[GOOGLE MEET INSTRUCTIONS SIGNED URL]",
          signedUrlError,
        );

        throw new Error(
          "Unable to generate the Google Meet instructions link.",
        );
      }

      googleMeetInstructionsUrl =
        signedUrlData.signedUrl;
    }

    let message: StaffEmailMessage;

    if (type === "payroll_id_onboarding") {
      if (!onboardingUrl) {
        throw new Error(
          "The secure employee onboarding invitation could not be created.",
        );
      }

      const employeeName = [
        applicant.first_name,
        applicant.last_name,
      ]
        .filter(
          (value): value is string =>
            typeof value === "string",
        )
        .map((value) => value.trim())
        .filter(Boolean)
        .join(" ");

      const safeName = employeeName || "there";

      const subject =
        "Tevuah Reserve – Complete Your Employee Onboarding";

      const text = `Dear ${safeName},

Welcome to Tevuah Reserve.

Please use the secure link below to complete your employee onboarding information:

${onboardingUrl}

For your security, this invitation is temporary and will expire. After opening the link, you will be asked to verify your email address with a one-time code.


Kind regards,
Human Resources
Tevuah Reserve`;

      const escapeHtml = (value: string) =>
        value.replace(/[&<>"']/g, (character) => {
          const replacements: Record<string, string> = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          };

          return replacements[character] ?? character;
        });

      const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:24px;background:#f4f2eb;font-family:Arial,Helvetica,sans-serif;color:#26352e;">
    <main style="max-width:620px;margin:0 auto;padding:32px;background:#ffffff;border:1px solid #e3dfd3;">
      <h1 style="color:#153c30;font-size:24px;">Tevuah Reserve</h1>
      <p>Dear ${escapeHtml(safeName)},</p>
      <p>Welcome to Tevuah Reserve.</p>
      <p>Please use the secure link below to complete your employee onboarding information:</p>
      <table
        role="presentation"
        cellspacing="0"
        cellpadding="0"
        style="margin:24px 0;"
      >
        <tr>
          <td
            align="center"
            bgcolor="#ffffff"
            style="background-color:#ffffff;border:1px solid #1a1a1a;border-radius:6px;"
          >
            <a
              href="${escapeHtml(onboardingUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              style="
                display:inline-block;
                padding:16px 30px;
                background-color:#ffffff;
                color:#111111;
                font-family:Arial,Helvetica,sans-serif;
                font-size:15px;
                font-weight:700;
                letter-spacing:0.3px;
                text-decoration:none;
                line-height:1.5;
                border-radius:6px;
              "
            >
              Open Secure Employee Onboarding
            </a>
          </td>
        </tr>
      </table>
      <p>For your security, this invitation is temporary and will expire. After opening the link, you will be asked to verify your email address with a one-time code.</p>
      <p>Kind regards,<br />Human Resources<br />Tevuah Reserve</p>
    </main>
  </body>
</html>`;

      message = { subject, text, html };
    } else {
      message = buildStaffRecruitmentEmail(
        type,
        applicant as StaffEmailApplicant,
        undefined,
        googleMeetInstructionsUrl,
      );
    }

if (type === "welcome_onboarding") {
  if (
    !applicant.handbook_storage_path ||
    !applicant.handbook_file_name ||
    !applicant.handbook_content_type
  ) {
    return NextResponse.json(
      { error: "Upload a handbook before sending onboarding." },
      { status: 400 },
    );
  }

  const { data: handbook, error: handbookError } = await admin.storage
    .from("staff-handbooks")
    .download(applicant.handbook_storage_path);

  if (handbookError || !handbook) {
    return NextResponse.json(
      { error: "Unable to retrieve the handbook attachment." },
      { status: 500 },
    );
  }

  if (handbook.size > 10 * 1024 * 1024) {
    return NextResponse.json(
      { error: "Handbook exceeds 10 MB." },
      { status: 400 },
    );
  }

  attachments = [
    {
      filename: applicant.handbook_file_name,
      content: Buffer.from(await handbook.arrayBuffer()),
      contentType: applicant.handbook_content_type,
    },
  ];
}

    // Record the attempt before contacting SMTP.
    const { data: log, error: logError } = await admin
      .from("staff_recruitment_email_logs")
      .insert({
        applicant_id: id,
        email_type: type,
        recipient_email: applicant.email,
        subject: message.subject,
        body_text: message.text,
        delivery_status: "sending",
        attempt_number: 1,
      })
      .select("id")
      .single();

    if (logError || !log) {
      console.error("[STAFF EMAIL LOG]", logError);

      return NextResponse.json(
        { error: "Unable to create email audit record." },
        { status: 500 },
      );
    }

    let delivery;

    try {
      delivery = await sendApplicationMail({
        to: applicant.email,
        subject: message.subject,
        text: message.text,
        html: message.html,
        attachments,
      });
    } catch (error) {
      delivery = {
        sent: false,
        error:
          error instanceof Error
            ? error.message
            : "Unexpected SMTP failure.",
      };
    }

    const { error: updateLogError } = await admin
      .from("staff_recruitment_email_logs")
      .update({
        delivery_status: delivery.sent ? "sent" : "failed",
        provider_message_id: delivery.messageId ?? null,
        error_message: delivery.error ?? null,
        sent_at: delivery.sent
          ? new Date().toISOString()
          : null,
      })
      .eq("id", log.id);

    if (updateLogError) {
      console.error(
        "[STAFF EMAIL] Unable to finalize email log",
        updateLogError,
      );

      return NextResponse.json(
        {
          error:
            "Email delivery was attempted, but its audit record could not be finalized. Check SMTP logs before sending again.",
        },
        { status: 500 },
      );
    }

    if (!delivery.sent) {
      if (
        type === "payroll_id_onboarding" &&
        onboardingIdForInvitation
      ) {
        const restoreState = previousInvitationState;

        const { error: restoreError } = await admin
          .from("staff_onboarding")
          .update({
            onboarding_status:
              restoreState?.onboarding_status ?? "not_started",

            invitation_token_hash:
              restoreState?.invitation_token_hash ?? null,

            invitation_expires_at:
              restoreState?.invitation_expires_at ?? null,

            invitation_sent_at:
              restoreState?.invitation_sent_at ?? null,

            updated_at: new Date().toISOString(),
          })
          .eq("id", onboardingIdForInvitation);

        if (restoreError) {
          console.error(
            "[STAFF ONBOARDING INVITATION RESTORE]",
            restoreError,
          );
        }
      }

      return NextResponse.json(
        {
          error:
            delivery.error ??
            "Recruitment email delivery failed.",
        },
        { status: 502 },
      );
    }


    /*
     * A replacement invitation has been delivered.
     * Invalidate outstanding verification codes and
     * revoke temporary sessions from the previous invitation.
     */
    if (
      type === "payroll_id_onboarding" &&
      onboardingIdForInvitation
    ) {
      const invalidatedAt = new Date().toISOString();

      const [
        verificationInvalidation,
        sessionRevocation,
      ] = await Promise.all([
        admin
          .from("staff_onboarding_verifications")
          .update({
            invalidated_at: invalidatedAt,
            updated_at: invalidatedAt,
          })
          .eq("onboarding_id", onboardingIdForInvitation)
          .is("consumed_at", null)
          .is("invalidated_at", null),

        admin
          .from("staff_onboarding_sessions")
          .update({
            revoked_at: invalidatedAt,
          })
          .eq("onboarding_id", onboardingIdForInvitation)
          .is("revoked_at", null),
      ]);

      if (
        verificationInvalidation.error ||
        sessionRevocation.error
      ) {
        console.error(
          "[STAFF ONBOARDING REPLACEMENT CLEANUP]",
          {
            verificationError:
              verificationInvalidation.error,
            sessionError:
              sessionRevocation.error,
          },
        );

        return NextResponse.json(
          {
            error:
              "The new invitation was delivered, but the previous onboarding access could not be fully invalidated. Please contact an administrator.",
          },
          { status: 500 },
        );
      }
    }


    // Status updates are secondary to the email audit record.
    // Avoid moving backwards if an earlier email is resent.
    const statusRank: Record<string, number> = {
      new: 0,
      application_acknowledged: 1,
      interview_invited: 2,
      interview_scheduled: 3,
      reminder_sent: 4,
      interview_completed: 5,
      hired: 6,
      not_selected: 6,
    };

    const nextStatus = STATUS_BY_EMAIL[type];
    const currentStatus = applicant.recruitment_status;

    if (
      nextStatus &&
      currentStatus !== "hired" &&
      currentStatus !== "not_selected" &&
      (statusRank[nextStatus] ?? 0) >
        (statusRank[currentStatus] ?? 0)
    ) {
      const { error: statusError } = await admin
        .from("staff_applicants")
        .update({
          recruitment_status: nextStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("recruitment_status", currentStatus);

      if (statusError) {
        console.error("[STAFF EMAIL STATUS]", statusError);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Email accepted by the SMTP server.",
      messageId: delivery.messageId ?? null,
    });
  } catch (error) {
    console.error("[STAFF EMAIL] Unexpected error", error);

    return NextResponse.json(
      { error: "Unexpected recruitment email error." },
      { status: 500 },
    );
  }
}
