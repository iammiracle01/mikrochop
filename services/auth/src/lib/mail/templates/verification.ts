interface VerificationEmailProps {
  firstName: string;
  code: string;
  appName: string;
}

export function verificationEmail({ firstName, code, appName }: VerificationEmailProps): string {
  return `
    <!DOCTYPE html>
    <html>
      <head></head>
      <body style="background-color: #f6f9fc; font-family: Arial, sans-serif;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #ffffff; border-radius: 8px; padding: 40px;">
            <h1 style="font-size: 24px; color: #333;">Hi, ${firstName}!</h1>
            <p style="font-size: 16px; color: #555;">
              Your verification code for ${appName} is:
            </p>
            <div style="background-color: #f4f4f4; border-radius: 8px; padding: 24px; text-align: center; margin: 24px 0;">
              <p style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #333; margin: 0;">
                ${code}
              </p>
            </div>
            <p style="font-size: 14px; color: #888;">
              This code expires in <strong>10 minutes</strong>.
            </p>
            <p style="font-size: 14px; color: #888;">
              If you didn't request this, please ignore the email.
            </p>
          </div>
        </div>
      </body>
    </html>
  `;
}