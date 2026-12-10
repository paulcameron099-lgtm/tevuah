import "server-only";

import { notFound, redirect } from "next/navigation";

import { createAdminClient } from "@/src/lib/supabase/admin";
import { getCurrentUser } from "@/src/lib/auth/get-current-user";

import StaffApplicantDetails from "@/src/components/admin/staff/staff-applicant-details";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function StaffApplicantPage({
  params,
}: PageProps) {
  /* ADMIN AUTHORIZATION */

  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/login");
  }

  if (
    currentUser.role !== "admin" &&
    currentUser.role !== "super_admin"
  ) {
    redirect("/dashboard");
  }

  /* VALIDATE APPLICANT ID */

  const { id } = await params;

  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  const supabase = createAdminClient();

  /* RETRIEVE APPLICANT */

  const {
    data: applicant,
    error: applicantError,
  } = await supabase
    .from("staff_applicants")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (applicantError) {
    console.error(
      "[STAFF APPLICANT PAGE] Applicant retrieval failed.",
    );

    throw new Error(
      "Unable to retrieve staff applicant.",
    );
  }

  if (!applicant) {
    notFound();
  }

  /* RETRIEVE RECRUITMENT EMAIL HISTORY */

  const {
    data: emailLogs,
    error: emailLogsError,
  } = await supabase
    .from("staff_recruitment_email_logs")
    .select(`
      id,
      email_type,
      subject,
      recipient_email,
      body_text,
      delivery_status,
      attempt_number,
      provider_message_id,
      error_message,
      created_at,
      sent_at
    `)
    .eq("applicant_id", applicant.id)
    .order("created_at", {
      ascending: false,
    });

  if (emailLogsError) {
    console.error(
      "[STAFF APPLICANT PAGE] Email history retrieval failed.",
    );

    throw new Error(
      "Unable to retrieve recruitment email history.",
    );
  }

  /* RENDER EXISTING STAFF MANAGEMENT COMPONENT */

  return (
    <StaffApplicantDetails
      applicant={{
        ...applicant,
        interview_options: Array.isArray(
          applicant.interview_options,
        )
          ? applicant.interview_options
          : [],
      }}
      emailLogs={emailLogs ?? []}
    />
  );
}