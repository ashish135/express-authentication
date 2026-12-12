const otpTemplate = (otp) => {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>OTP Verification</title>
    </head>

    <body style="margin:0; padding:0; background-color:#f1f5f9; font-family:Arial,sans-serif;">

      <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
        <tr>
          <td align="center" style="padding:40px 15px;">

            <table width="100%" cellpadding="0" cellspacing="0" role="presentation"
              style="max-width:500px; background-color:#ffffff; border-radius:12px;">

              <tr>
                <td align="center" style="padding:30px;">

                  <h2 style="color:#4f46e5; margin:0 0 25px;">
                    ${process.env.APP_NAME}
                  </h2>

                  <h1 style="font-size:24px; color:#111827;">
                    Verify your email address
                  </h1>

                  <p style="font-size:15px; line-height:24px; color:#64748b;">
                    Please use the following One-Time Password (OTP)
                    to complete your email verification.
                  </p>

                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                    <tr>
                      <td align="center"
                        style="background-color:#eef2ff; padding:25px; border-radius:8px;">

                        <p style="font-size:12px; color:#6366f1; letter-spacing:1px;">
                          YOUR VERIFICATION CODE
                        </p>

                        <span style="font-size:36px; font-weight:bold; letter-spacing:8px; color:#4338ca;">
                          ${otp}
                        </span>

                      </td>
                    </tr>
                  </table>

                  <p style="font-size:14px; color:#475569; margin-top:25px;">
                    This code is valid for <strong>5 minutes</strong>.
                  </p>

                  <hr style="border:0; border-top:1px solid #e2e8f0; margin:25px 0;">

                  <p style="font-size:14px; line-height:22px; color:#64748b;">
                    If you did not request this code, please ignore
                    this email. Never share your OTP with anyone.
                  </p>

                  <p style="font-size:14px; color:#334155;">
                    Best regards,<br>
                    <strong>${process.env.APP_NAME} Team</strong>
                  </p>

                </td>
              </tr>

              <tr>
                <td align="center"
                  style="background-color:#f8fafc; padding:20px; border-radius:0 0 12px 12px;">

                  <p style="font-size:12px; color:#64748b;">
                    &copy; ${new Date().getFullYear()} ${process.env.APP_NAME}.
                    All rights reserved.
                  </p>

                  <p style="font-size:11px; color:#94a3b8;">
                    This is an automated email. Please do not reply.
                  </p>

                </td>
              </tr>

            </table>

          </td>
        </tr>
      </table>

    </body>
    </html>
  `;
};

export default otpTemplate;