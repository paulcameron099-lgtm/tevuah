import "server-only";

export type EmployeeOnboardingConfirmationInput = {
  firstName: string;
  lastName: string;
  positionTitle: string;
  submittedAt: string;
  onboardingReference: string;
};

export type EmployeeOnboardingConfirmationMessage = {
  subject: string;
  text: string;
  html: string;
};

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
    timeZone: "UTC",
  }).format(date);
}

export function buildEmployeeOnboardingConfirmationEmail(
  input: EmployeeOnboardingConfirmationInput,
): EmployeeOnboardingConfirmationMessage {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const positionTitle = input.positionTitle.trim();
  const reference = input.onboardingReference.trim();

  if (!firstName || !lastName || !positionTitle || !reference) {
    throw new Error(
      "Required employee confirmation information is missing.",
    );
  }

  const fullName = `${firstName} ${lastName}`;

  const submissionDate = formatSubmissionDate(
    input.submittedAt,
  );

  const subject =
    "Employee Onboarding Submission Received – Tevuah Reserve";

  const text = [
    `Dear ${firstName},`,
    "",
    "Thank you for completing your employee onboarding submission.",
    "",
    "We are pleased to confirm that Tevuah Reserve has successfully received your submitted onboarding information.",
    "",
    "SUBMISSION DETAILS",
    "",
    `Employee Name: ${fullName}`,
    `Assigned Position: ${positionTitle}`,
    `Submission Date: ${submissionDate} (UTC)`,
    `Onboarding Reference: ${reference}`,
    "Submission Status: Received",
    "",
    "Our team will review your submission and contact you regarding the next steps in your employment process.",
    "",
    "No further action is required at this time unless requested by our team.",
    "",
    "Please retain this email for your records.",
    "",
    "We appreciate your cooperation and look forward to welcoming you to Tevuah Reserve.",
    "",
    "Kind regards,",
    "",
    "Tevuah Reserve",
    "Employee Onboarding Team",
    "",
    "This is an automated confirmation of your submission. It does not constitute final approval of your onboarding.",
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
            <td
              align="center"
              style="
                background-color:#153c30;
                padding:36px 24px;
              "
            >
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
                Employee Onboarding
              </div>
            </td>
          </tr>

          <!-- GOLD DIVIDER -->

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
                Submission Confirmation
              </div>

              <h1 style="
                margin:14px 0 24px;
                font-family:Georgia,serif;
                font-size:28px;
                line-height:1.4;
                font-weight:normal;
                color:#153c30;
              ">
                Your Onboarding Information Has Been Received
              </h1>

              <p style="
                font-size:14px;
                line-height:1.8;
              ">
                Dear ${escapeHtml(firstName)},
              </p>

              <p style="
                font-size:14px;
                line-height:1.8;
              ">
                Thank you for completing your employee
                onboarding submission.
              </p>

              <p style="
                font-size:14px;
                line-height:1.8;
              ">
                We are pleased to confirm that Tevuah Reserve
                has successfully received your submitted
                onboarding information.
              </p>

              <!-- SUBMISSION STATUS -->

              <table
                role="presentation"
                width="100%"
                cellpadding="0"
                cellspacing="0"
                style="
                  margin:24px 0;
                  background-color:#edf4ef;
                  border:1px solid #d4e4d8;
                "
              >
                <tr>
                  <td style="padding:18px;">
                    <div style="
                      color:#153c30;
                      font-size:15px;
                      font-weight:bold;
                    ">
                      Submission Received
                    </div>

                    <div style="
                      margin-top:8px;
                      font-size:13px;
                      line-height:1.7;
                      color:#52645a;
                    ">
                      Your submitted information has been
                      received and is awaiting review.
                    </div>
                  </td>
                </tr>
              </table>

              <!-- SUBMISSION DETAILS -->

              <h2 style="
                margin:28px 0 14px;
                font-family:Georgia,serif;
                font-size:20px;
                color:#153c30;
                font-weight:normal;
              ">
                Submission Details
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
                  "Assigned Position",
                  positionTitle,
                )}

                ${buildDetailRow(
                  "Submission Date",
                  `${submissionDate} (UTC)`,
                )}

                ${buildDetailRow(
                  "Onboarding Reference",
                  reference,
                )}

                ${buildDetailRow(
                  "Submission Status",
                  "Received",
                  true,
                )}
              </table>

              <!-- NEXT STEPS -->

              <h2 style="
                margin:28px 0 14px;
                font-family:Georgia,serif;
                font-size:20px;
                color:#153c30;
                font-weight:normal;
              ">
                What Happens Next?
              </h2>

              <p style="
                font-size:14px;
                line-height:1.8;
              ">
                Our team will review your submission and
                contact you regarding the next steps in
                your employment process.
              </p>

              <p style="
                font-size:14px;
                line-height:1.8;
              ">
                No further action is required at this time
                unless requested by our team.
              </p>

              <p style="
                font-size:14px;
                line-height:1.8;
              ">
                Please retain this email for your records.
              </p>

              <p style="
                font-size:14px;
                line-height:1.8;
              ">
                We appreciate your cooperation and look
                forward to welcoming you to Tevuah Reserve.
              </p>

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
                  Employee Onboarding Team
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
                This is an automated confirmation of your
                submission. It does not constitute final
                approval of your onboarding.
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

function buildDetailRow(
  label: string,
  value: string,
  isLast = false,
): string {
  const border = isLast
    ? ""
    : "border-bottom:1px solid #e5e2d8;";

  return `
    <tr>
      <td style="
        padding:14px 16px;
        ${border}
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