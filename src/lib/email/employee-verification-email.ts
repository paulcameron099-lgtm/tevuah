
import "server-only";

type EmployeeVerificationEmailInput = {
  firstName: string;
  code: string;
};

type EmployeeVerificationEmailMessage = {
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

export function buildEmployeeVerificationEmail(
  input: EmployeeVerificationEmailInput,
): EmployeeVerificationEmailMessage {
  const firstName =
    input.firstName.trim() || "Employee";

  const code = input.code.trim();

  if (!/^\d{6}$/.test(code)) {
    throw new Error(
      "Invalid employee verification code.",
    );
  }

  const safeName = escapeHtml(firstName);
  const safeCode = escapeHtml(code);

  const subject =
    "Your Employee Onboarding Verification Code";

  const text = `Dear ${firstName},

You have requested access to your Tevuah Reserve employee onboarding portal.

Your verification code is:

${code}

This code is valid for 10 minutes.

If the code expires, you may request another code from the employee onboarding page.

Please do not share this verification code with anyone, including company representatives.

If you did not request this code, you may disregard this email.

Kind regards,
Human Resources
Tevuah Reserve`;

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
  color:#24382f;
">

  <table
    role="presentation"
    width="100%"
    cellspacing="0"
    cellpadding="0"
    style="background-color:#f4f2eb;"
  >
    <tr>
      <td align="center" style="padding:32px 12px;">

        <table
          role="presentation"
          width="100%"
          cellspacing="0"
          cellpadding="0"
          style="
            max-width:600px;
            background-color:#ffffff;
            border:1px solid #e3e0d7;
          "
        >

          <tr>
            <td align="center" style="
              background-color:#153c30;
              padding:36px 24px;
            ">
              <div style="
                color:#d9c18c;
                font-family:Georgia,serif;
                font-size:26px;
                letter-spacing:3px;
              ">
                TEVUAH RESERVE
              </div>

              <div style="
                color:#e1d4b6;
                font-size:11px;
                letter-spacing:2px;
                margin-top:12px;
              ">
                EMPLOYEE ONBOARDING
              </div>
            </td>
          </tr>

          <tr>
            <td style="
              padding:36px 28px;
              font-size:15px;
              line-height:1.8;
            ">

              <h1 style="
                margin:0 0 24px;
                font-family:Georgia,serif;
                font-size:25px;
                font-weight:normal;
                color:#153c30;
              ">
                Verify Your Email Address
              </h1>

              <p>Dear ${safeName},</p>

              <p>
                You have requested access to your
                Tevuah Reserve employee onboarding
                portal.
              </p>

              <p>
                Please enter the verification code
                below on the onboarding page.
              </p>

              <table
                role="presentation"
                width="100%"
                cellspacing="0"
                cellpadding="0"
                style="margin:28px 0;"
              >
                <tr>
                  <td align="center" style="
                    background-color:#f4f2eb;
                    border:1px solid #ded8c9;
                    padding:28px 12px;
                  ">

                    <div style="
                      font-size:11px;
                      letter-spacing:2px;
                      color:#68766d;
                    ">
                      VERIFICATION CODE
                    </div>

                    <div style="
                      font-size:36px;
                      font-weight:bold;
                      letter-spacing:8px;
                      color:#153c30;
                      margin:12px 0;
                    ">
                      ${safeCode}
                    </div>

                    <div style="
                      font-size:12px;
                      color:#68766d;
                    ">
                      Valid for 10 minutes
                    </div>

                  </td>
                </tr>
              </table>

              <p>
                If your code expires, you may request
                another verification code from the
                employee onboarding page.
              </p>

              <div style="
                background-color:#f7f5ef;
                border-left:3px solid #b49a61;
                padding:16px;
                margin:24px 0;
                font-size:13px;
              ">
                <strong>Security notice</strong>

                <p style="margin:8px 0 0;">
                  Please do not share this verification
                  code with anyone, including company
                  representatives.
                </p>
              </div>

              <p>
                If you did not request this code,
                you may disregard this email.
              </p>

              <p style="margin-top:28px;">
                Kind regards,<br />
                <strong>Human Resources</strong><br />
                Tevuah Reserve
              </p>

            </td>
          </tr>

          <tr>
            <td align="center" style="
              background-color:#153c30;
              padding:24px;
              color:#e1d4b6;
              font-size:12px;
              line-height:1.7;
            ">
              Tevuah Reserve<br />
              Employee Onboarding
            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>`;

  return {
    subject,
    text,
    html,
  };
}
