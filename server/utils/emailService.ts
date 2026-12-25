import nodemailer from 'nodemailer';

interface SendResetEmailParams {
  email: string;
  name: string;
  resetLink: string;
}

const escapeHtml = (str: string) =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const sendResetPasswordEmail = async ({ email, name, resetLink }: SendResetEmailParams): Promise<{ sent: boolean; message: string; debugLink?: string }> => {
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpSecure = process.env.SMTP_SECURE === 'true';
  const smtpFrom = process.env.SMTP_FROM || '"Social Circle" <support@socialcircle.com>';
  const safeName = escapeHtml(name);
  const safeResetLink = escapeHtml(resetLink);

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Reset Your Password</title>
      <style>
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          background-color: #f8fafc;
          margin: 0;
          padding: 0;
          -webkit-font-smoothing: antialiased;
        }
        .container {
          max-width: 580px;
          margin: 40px auto;
          background-color: #ffffff;
          border-radius: 24px;
          border: 1px solid #e2e8f0;
          overflow: hidden;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
        }
        .header {
          background-color: #10b981;
          background-image: linear-gradient(135deg, #10b981 0%, #059669 100%);
          padding: 32px;
          text-align: center;
          color: #ffffff;
        }
        .header h1 {
          margin: 0;
          font-size: 24px;
          font-weight: 700;
          letter-spacing: -0.025em;
        }
        .content {
          padding: 40px 32px;
          color: #334155;
          line-height: 1.6;
        }
        .greeting {
          font-size: 16px;
          font-weight: 600;
          margin-top: 0;
          margin-bottom: 12px;
          color: #0f172a;
        }
        .body-text {
          font-size: 15px;
          margin-bottom: 28px;
          color: #475569;
        }
        .button-container {
          text-align: center;
          margin-bottom: 28px;
        }
        .btn-reset {
          display: inline-block;
          background-color: #10b981;
          color: #ffffff !important;
          text-decoration: none;
          font-weight: 600;
          font-size: 14px;
          padding: 12px 28px;
          border-radius: 12px;
          box-shadow: 0 4px 12px rgba(16, 185, 129, 0.2);
          transition: background-color 0.2s ease;
        }
        .link-text {
          font-size: 12px;
          color: #94a3b8;
          word-break: break-all;
          background-color: #f1f5f9;
          padding: 12px;
          border-radius: 8px;
          margin-bottom: 28px;
        }
        .warning-text {
          font-size: 13px;
          color: #64748b;
          background-color: #fef3c7;
          border-left: 4px solid #f59e0b;
          padding: 12px;
          border-radius: 6px;
          margin-bottom: 28px;
        }
        .footer {
          padding: 24px 32px;
          background-color: #f8fafc;
          border-top: 1px solid #e2e8f0;
          text-align: center;
          font-size: 12px;
          color: #64748b;
        }
        .footer p {
          margin: 4px 0;
        }
        .footer a {
          color: #10b981;
          text-decoration: none;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Social Circle</h1>
        </div>
        <div class="content">
          <p class="greeting">Hi ${safeName},</p>
          <p class="body-text">We received a request to reset the password for your account on Social Circle. To proceed, please click the secure button below to choose a new password.</p>
          
          <div class="button-container">
            <a href="${safeResetLink}" class="btn-reset" target="_blank">Reset Password</a>
          </div>

          <div class="warning-text">
            <strong>Important security notice:</strong> This password reset link will expire in <strong>15 minutes</strong> for security reasons and can only be used once. If you did not make this request, you can safely ignore this email and your password will remain unchanged.
          </div>

          <p class="body-text" style="margin-bottom: 8px; font-size: 13px; font-weight: 600;">If the button above does not work, copy and paste the following URL into your browser:</p>
          <div class="link-text">${safeResetLink}</div>
        </div>
        <div class="footer">
          <p>Need support? Reply directly to this email or contact us at <a href="mailto:support@socialcircle.com">support@socialcircle.com</a>.</p>
          <p style="margin-top: 12px; font-size: 11px;">&copy; 2026 Social Circle. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  // Check if SMTP is configured
  if (!smtpHost || !smtpUser || !smtpPass) {
    console.warn('---------------------------------------------------------');
    console.warn('⚠️ SMTP Email service is not configured (missing env secrets).');
    console.warn(`Fallback console logging for user: ${name} (${email})`);
    console.warn(`RESET LINK: ${resetLink}`);
    console.warn('---------------------------------------------------------');
    
    return {
      sent: true,
      message: 'Reset link generated (SMTP not configured, printed to console).',
      ...(process.env.NODE_ENV !== 'production' ? { debugLink: resetLink } : {})
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: smtpFrom,
      to: email,
      subject: 'Reset your Social Circle password',
      text: `Hi ${name},\n\nPlease use the following link to reset your password: ${resetLink}\n\nThis link is valid for 15 minutes.`,
      html: htmlContent,
    });

    return {
      sent: true,
      message: 'Reset email sent successfully.'
    };
  } catch (error: any) {
    console.error('Nodemailer failed to send email:', error);
    return {
      sent: false,
      message: `Failed to send email. Error: ${error.message}`,
      ...(process.env.NODE_ENV !== 'production' ? { debugLink: resetLink } : {})
    };
  }
};
