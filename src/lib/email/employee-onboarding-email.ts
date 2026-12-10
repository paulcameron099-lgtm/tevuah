import "server-only";

export type EmployeeOnboardingEmailInput = {
  firstName: string;
  lastName: string;
  email: string;
  positionTitle: string;
  payrollPreference: "direct_deposit" | "check" | "other";
  submittedAt: string;
  onboardingReference: string;
  applicantId: string;
};

export type EmployeeOnboardingEmailMessage = {
  subject: string;
  text: string;
  html: string;
};

const PAYROLL_LABELS = {
  direct_deposit: "Direct Deposit",
  check: "Check",
  other: "Other Payment Arrangement",
} as const;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatSubmissionDate(value: string): string {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    throw new Error("Invalid onboarding submission date.");
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(date);
}

function getReviewUrl(applicantId: string): string {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(applicantId)) {
    throw new Error("Invalid applicant reference.");
  }

  const configuredUrl =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL;

  if (!configuredUrl) {
    throw new Error("Application URL is not configured.");
  }

  const url = new URL(
    `/admin/staff/${applicantId}/onboarding`,
    configuredUrl,
  );

  if (
    process.env.NODE_ENV === "production" &&
    url.protocol !== "https:"
  ) {
    throw new Error(
      "Employee onboarding review requires HTTPS.",
    );
  }

  return url.toString();
}

function buildDetailRow(
  label: string,
  value: string,
  isLast = false,
): string {
  return `
    <tr>
      <td style="
        padding:15px 18px;
        ${isLast ? "" : "border-bottom:1px solid #e5e2d8;"}
      ">
        <div style="
          font-size:11px;
          text-transform:uppercase;
          letter-spacing:1px;
          color:#6b7280;
        ">
          ${escapeHtml(label)}
        </div>

        <div style="
          margin-top:6px;
          font-size:14px;
          font-weight:bold;
          color:#153c30;
          overflow-wrap:anywhere;
        ">
          ${escapeHtml(value)}
        </div>
      </td>
    </tr>
  `;
}

export function buildEmployeeOnboardingEmail(
  input: EmployeeOnboardingEmailInput,
): EmployeeOnboardingEmailMessage {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const email = input.email.trim();
  const positionTitle = input.positionTitle.trim();
  const reference = input.onboardingReference.trim();

  if (
    !firstName ||
    !lastName ||
    !email ||
    !positionTitle ||
    !reference
  ) {
    throw new Error(
      "Required employee onboarding information is missing.",
    );
  }

  const fullName = `${firstName} ${lastName}`;

  const payrollPreference =
    PAYROLL_LABELS[input.payrollPreference];

  if (!payrollPreference) {
    throw new Error("Invalid payroll preference.");
  }

  const submissionDate = formatSubmissionDate(
    input.submittedAt,
  );

  const reviewUrl = getReviewUrl(input.applicantId);

  const subject =
    "New Employee Onboarding Submission";

  const text = [
    "Dear Team,",
    "",
    "A new employee onboarding submission has been received by Tevuah Reserve.",
    "",
    "EMPLOYEE DETAILS",
    "",
    `Employee Name: ${fullName}`,
    `Email Address: ${email}`,
    `Assigned Position: ${positionTitle}`,
    `Payroll Preference: ${payrollPreference}`,
    `Submission Date: ${submissionDate}`,
    `Onboarding Reference: ${reference}`,
    "Submission Status: Awaiting Review",
    "",
    "Please review the employee's submitted onboarding information through the authorized administration portal.",
    "",
    "REVIEW EMPLOYEE ONBOARDING",
    reviewUrl,
    "",
    "Administrator authentication and appropriate permissions are required.",
    "",
    "This notification confirms receipt of the submitted information. It does not indicate that payroll or identity verification has been completed.",
    "",
    "Kind regards,",
    "",
    "Tevuah Reserve",
    "Employee Onboarding System",
  ].join("\n");

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta
    name="viewport"
    content="width=device-width, initial-scale=1.0"
  />
  <title>${escapeHtml(subject)}</title>
</head>

<body style="
  margin:0;
  padding:0;
  background-color:#f4f2eb;
  font-family:Arial,Helvetica,sans-serif;
  color:#374151;
">

  <table
    role="presentation"
    width="100%"
    cellpadding="0"
    cellspacing="0"
    style="background-color:#f4f2eb;"
  >
    <tr>
      <td align="center" style="padding:32px 12px;">

        <table
          role="presentation"
          width="100%"
          cellpadding="0"
          cellspacing="0"
          style="
            max-width:640px;
            background-color:#ffffff;
            border:1px solid #e5e2d8;
          "
        >

          <!-- HEADER -->

          <tr>
            <td align="center" style="
              background-color:#153c30;
              padding:36px 24px;
            ">

              <div style="
                font-family:Georgia,serif;
                font-size:27px;
                letter-spacing:3px;
                color:#d5bf8c;
              ">
                TEVUAH RESERVE
              </div>

              <div style="
                margin-top:12px;
                font-size:11px;
                letter-spacing:2px;
                color:#ffffff;
                text-transform:uppercase;
              ">
                Employee Administration
              </div>

            </td>
          </tr>

          <tr>
            <td style="
              height:4px;
              background-color:#b49a61;
            "></td>
          </tr>

          <!-- MAIN CONTENT -->

          <tr>
            <td style="padding:36px 28px;">

              <div style="
                font-size:11px;
                letter-spacing:2px;
                text-transform:uppercase;
                color:#9b814b;
                font-weight:bold;
              ">
                Internal Notification
              </div>

              <h1 style="
                margin:14px 0 24px;
                font-family:Georgia,serif;
                font-size:28px;
                line-height:1.4;
                font-weight:normal;
                color:#153c30;
              ">
                New Employee Onboarding Submission
              </h1>

              <p style="
                font-size:14px;
                line-height:1.8;
              ">
                Dear Team,
              </p>

              <p style="
                font-size:14px;
                line-height:1.8;
              ">
                A new employee onboarding submission
                has been received by Tevuah Reserve.
              </p>

              <!-- STATUS -->

              <table
                role="presentation"
                width="100%"
                cellpadding="0"
                cellspacing="0"
                style="
                  margin:24px 0;
                  background-color:#faf6e9;
                  border:1px solid #e5d7ae;
                "
              >
                <tr>
                  <td style="padding:18px;">

                    <div style="
                      color:#80682f;
                      font-size:15px;
                      font-weight:bold;
                    ">
                      Awaiting Administrative Review
                    </div>

                    <div style="
                      margin-top:8px;
                      font-size:13px;
                      line-height:1.7;
                      color:#6b6048;
                    ">
                      An employee onboarding submission
                      is available for authorized review.
                    </div>

                  </td>
                </tr>
              </table>

              <!-- EMPLOYEE DETAILS -->

              <h2 style="
                margin:28px 0 14px;
                font-family:Georgia,serif;
                font-size:20px;
                color:#153c30;
                font-weight:normal;
              ">
                Employee Details
              </h2>

              <table
                role="presentation"
                width="100%"
                cellpadding="0"
                cellspacing="0"
                style="
                  background-color:#f8f7f3;
                  border:1px solid #e5e2d8;
                "
              >

                ${buildDetailRow(
                  "Employee Name",
                  fullName,
                )}

                ${buildDetailRow(
                  "Email Address",
                  email,
                )}

                ${buildDetailRow(
                  "Assigned Position",
                  positionTitle,
                )}

                ${buildDetailRow(
                  "Payroll Preference",
                  payrollPreference,
                )}

                ${buildDetailRow(
                  "Submission Date",
                  submissionDate,
                )}

                ${buildDetailRow(
                  "Onboarding Reference",
                  reference,
                )}

                ${buildDetailRow(
                  "Submission Status",
                  "Awaiting Review",
                  true,
                )}

              </table>

              <!-- REVIEW INSTRUCTIONS -->

              <h2 style="
                margin:28px 0 14px;
                font-family:Georgia,serif;
                font-size:20px;
                color:#153c30;
                font-weight:normal;
              ">
                Administrative Review
              </h2>

              <p style="
                font-size:14px;
                line-height:1.8;
              ">
                Please review the employee's submitted
                onboarding information through the
                authorized administration portal.
              </p>

              <!-- REVIEW BUTTON -->

              <table
                role="presentation"
                width="100%"
                cellpadding="0"
                cellspacing="0"
                style="margin:28px 0 16px;"
              >
                <tr>
                  <td align="center">

                    <table
                      role="presentation"
                      cellpadding="0"
                      cellspacing="0"
                    >
                      <tr>
                        <td style="
                          background-color:#153c30;
                          border:1px solid #b49a61;
                          border-radius:5px;
                        ">

                          <a
                            href="${escapeHtml(reviewUrl)}"
                            target="_blank"
                            rel="noopener noreferrer"
                            style="
                              display:inline-block;
                              padding:17px 28px;
                              color:#ffffff;
                              font-size:14px;
                              font-weight:bold;
                              text-decoration:none;
                            "
                          >
                            Review Employee Onboarding
                          </a>

                        </td>
                      </tr>
                    </table>

                  </td>
                </tr>
              </table>

              <p style="
                margin:0 0 24px;
                font-size:12px;
                line-height:1.7;
                color:#6b7280;
                text-align:center;
              ">
                Administrator authentication and
                appropriate permissions are required.
              </p>

              <!-- SECURITY NOTICE -->

              <table
                role="presentation"
                width="100%"
                cellpadding="0"
                cellspacing="0"
                style="
                  background-color:#f4f2eb;
                  border:1px solid #e5e2d8;
                "
              >
                <tr>
                  <td style="padding:18px;">

                    <div style="
                      font-size:13px;
                      font-weight:bold;
                      color:#153c30;
                    ">
                      Confidentiality Notice
                    </div>

                    <p style="
                      margin:8px 0 0;
                      font-size:12px;
                      line-height:1.8;
                      color:#6b7280;
                    ">
                      This notification is intended for
                      authorized company personnel.
                      Do not forward it to unauthorized
                      recipients.
                    </p>

                    <p style="
                      margin:8px 0 0;
                      font-size:12px;
                      line-height:1.8;
                      color:#6b7280;
                    ">
                      Receipt of this submission does not
                      indicate that payroll or identity
                      verification has been completed.
                    </p>

                  </td>
                </tr>
              </table>

              <!-- SIGNATURE -->

              <div style="
                margin-top:30px;
                font-size:14px;
                line-height:1.8;
              ">
                Kind regards,

                <div style="
                  margin-top:14px;
                  font-weight:bold;
                  color:#153c30;
                ">
                  Tevuah Reserve
                </div>

                <div style="color:#6b7280;">
                  Employee Onboarding System
                </div>
              </div>

            </td>
          </tr>

          <!-- FOOTER -->

          <tr>
            <td style="
              padding:24px 28px;
              background-color:#f8f7f3;
              border-top:1px solid #e5e2d8;
            ">

              <p style="
                margin:0;
                font-size:11px;
                line-height:1.8;
                color:#6b7280;
                text-align:center;
              ">
                This is an automated internal notification
                generated by the Tevuah Reserve employee
                onboarding system.
              </p>

              <p style="
                margin:12px 0 0;
                font-size:11px;
                color:#9b814b;
                text-align:center;
              ">
                &copy; ${new Date().getUTCFullYear()}
                Tevuah Reserve. All rights reserved.
              </p>

            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>
  `.trim();

  return {
    subject,
    text,
    html,
  };
}