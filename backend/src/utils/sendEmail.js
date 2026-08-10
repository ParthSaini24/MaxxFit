const nodemailer = require('nodemailer');

/**
 * Resolves the frontend URL dynamically from:
 * 1. process.env.FRONTEND_URL (if configured)
 * 2. Express request Origin / Referer header (e.g. from Vercel deployment)
 * 3. Default localhost:5173 fallback
 */
const getFrontendUrl = (req) => {
  if (process.env.FRONTEND_URL) {
    return process.env.FRONTEND_URL.replace(/\/+$/, '');
  }
  if (req) {
    const origin = req.headers?.origin || (typeof req.get === 'function' ? req.get('origin') : null);
    if (origin && origin !== 'null') {
      return origin.replace(/\/+$/, '');
    }
    const referer = req.headers?.referer || (typeof req.get === 'function' ? req.get('referer') : null);
    if (referer) {
      try {
        const urlObj = new URL(referer);
        return urlObj.origin;
      } catch {}
    }
  }
  return 'http://localhost:5173';
};

/**
 * Creates a nodemailer transporter with explicit timeouts and sanitized credentials
 */
const createMailTransporter = (port = 465, secure = true) => {
  const user = (process.env.EMAIL_USER || '').trim();
  const pass = (process.env.EMAIL_PASS || '').replace(/\s+/g, '');

  if (!user || !pass) {
    throw new Error('Email credentials (EMAIL_USER / EMAIL_PASS) are not configured in environment variables.');
  }

  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port,
    secure,
    auth: { user, pass },
    connectionTimeout: 8000, // 8s connection timeout
    greetingTimeout: 8000,   // 8s greeting timeout
    socketTimeout: 10000,    // 10s socket timeout
  });
};

/**
 * Sends mail with automatic port fallback (Port 465 SSL -> Port 587 STARTTLS)
 */
const sendMailWithFallback = async (mailOptions) => {
  const user = (process.env.EMAIL_USER || '').trim();
  if (!user) {
    throw new Error('EMAIL_USER is not configured.');
  }

  // Ensure 'from' header is always present
  if (!mailOptions.from) {
    mailOptions.from = `"MaxxFit" <${user}>`;
  }

  try {
    // Primary attempt: Port 465 (SSL)
    const transporter = createMailTransporter(465, true);
    return await transporter.sendMail(mailOptions);
  } catch (primaryErr) {
    console.warn(`[Email] Primary SMTP port 465 failed (${primaryErr.message}). Retrying via port 587 STARTTLS...`);
    try {
      // Fallback attempt: Port 587 (STARTTLS)
      const fallbackTransporter = createMailTransporter(587, false);
      return await fallbackTransporter.sendMail(mailOptions);
    } catch (fallbackErr) {
      console.error(`[Email Error] SMTP delivery failed on both ports 465 and 587:`, fallbackErr.message);
      throw fallbackErr;
    }
  }
};

const sendVerificationEmail = async (toEmail, token, req = null) => {
  const frontendUrl = getFrontendUrl(req);
  const verifyUrl = `${frontendUrl}/verify-email?token=${token}`;

  const mailOptions = {
    from: `"MaxxFit" <${(process.env.EMAIL_USER || '').trim()}>`,
    to: toEmail,
    subject: 'Verify your MaxxFit account',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <style>
          body { margin: 0; padding: 0; background-color: #080b12; font-family: 'Segoe UI', Arial, sans-serif; }
          .wrapper { max-width: 520px; margin: 40px auto; background: #0f1520; border-radius: 16px; overflow: hidden; border: 1px solid rgba(245,166,35,0.15); }
          .header { background: linear-gradient(135deg, #0d1117 0%, #1a2035 100%); padding: 36px 40px 28px; text-align: center; border-bottom: 1px solid rgba(245,166,35,0.1); }
          .logo { font-size: 28px; font-weight: 900; color: #F5A623; letter-spacing: 1px; }
          .logo span { color: #ffffff; }
          .body { padding: 36px 40px; }
          h1 { color: #ffffff; font-size: 22px; font-weight: 700; margin: 0 0 12px; }
          p { color: #8892a4; font-size: 15px; line-height: 1.6; margin: 0 0 24px; }
          .btn { display: inline-block; background: #F5A623; color: #080b12; font-weight: 700; font-size: 15px; padding: 14px 36px; border-radius: 8px; text-decoration: none; letter-spacing: 0.5px; }
          .btn:hover { background: #e09418; }
          .divider { border: none; border-top: 1px solid rgba(255,255,255,0.07); margin: 28px 0; }
          .link-fallback { font-size: 12px; color: #4a5568; word-break: break-all; }
          .footer { padding: 20px 40px; text-align: center; }
          .footer p { color: #3a4455; font-size: 12px; margin: 0; }
        </style>
      </head>
      <body>
        <div class="wrapper">
          <div class="header">
            <div class="logo">Maxx<span>Fit</span></div>
          </div>
          <div class="body">
            <h1>Verify your email address</h1>
            <p>Thanks for signing up! Click the button below to verify your email and activate your MaxxFit account. This link expires in <strong style="color:#F5A623">24 hours</strong>.</p>
            <div style="text-align:center; margin: 28px 0;">
              <a href="${verifyUrl}" class="btn">Verify Email Address</a>
            </div>
            <hr class="divider" />
            <p style="margin-bottom:8px; font-size:13px;">If the button doesn't work, copy and paste this link into your browser:</p>
            <p class="link-fallback">${verifyUrl}</p>
          </div>
          <div class="footer">
            <p>If you didn't create a MaxxFit account, you can safely ignore this email.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  };

  const info = await sendMailWithFallback(mailOptions);
  console.log(`[Email] Verification email sent to ${toEmail} | MessageId: ${info.messageId}`);
  return info;
};

const sendPasswordResetEmail = async (toEmail, token, req = null) => {
  const frontendUrl = getFrontendUrl(req);
  const resetUrl = `${frontendUrl}/reset-password?token=${token}`;

  const mailOptions = {
    from: `"MaxxFit" <${(process.env.EMAIL_USER || '').trim()}>`,
    to: toEmail,
    subject: 'Reset your MaxxFit password',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <style>
          body { margin: 0; padding: 0; background-color: #080b12; font-family: 'Segoe UI', Arial, sans-serif; }
          .wrapper { max-width: 520px; margin: 40px auto; background: #0f1520; border-radius: 16px; overflow: hidden; border: 1px solid rgba(245,166,35,0.15); }
          .header { background: linear-gradient(135deg, #0d1117 0%, #1a2035 100%); padding: 36px 40px 28px; text-align: center; border-bottom: 1px solid rgba(245,166,35,0.1); }
          .logo { font-size: 28px; font-weight: 900; color: #F5A623; letter-spacing: 1px; }
          .logo span { color: #ffffff; }
          .body { padding: 36px 40px; }
          h1 { color: #ffffff; font-size: 22px; font-weight: 700; margin: 0 0 12px; }
          p { color: #8892a4; font-size: 15px; line-height: 1.6; margin: 0 0 24px; }
          .btn { display: inline-block; background: #F5A623; color: #080b12; font-weight: 700; font-size: 15px; padding: 14px 36px; border-radius: 8px; text-decoration: none; letter-spacing: 0.5px; }
          .btn:hover { background: #e09418; }
          .divider { border: none; border-top: 1px solid rgba(255,255,255,0.07); margin: 28px 0; }
          .link-fallback { font-size: 12px; color: #4a5568; word-break: break-all; }
          .footer { padding: 20px 40px; text-align: center; }
          .footer p { color: #3a4455; font-size: 12px; margin: 0; }
        </style>
      </head>
      <body>
        <div class="wrapper">
          <div class="header">
            <div class="logo">Maxx<span>Fit</span></div>
          </div>
          <div class="body">
            <h1>Reset your password</h1>
            <p>You requested a password reset for your MaxxFit account. Click the button below to set a new password. This secure link expires in <strong style="color:#F5A623">15 minutes</strong>.</p>
            <div style="text-align:center; margin: 28px 0;">
              <a href="${resetUrl}" class="btn">Reset Password</a>
            </div>
            <hr class="divider" />
            <p style="margin-bottom:8px; font-size:13px;">If the button doesn't work, copy and paste this link into your browser:</p>
            <p class="link-fallback">${resetUrl}</p>
          </div>
          <div class="footer">
            <p>If you didn't request a password reset, you can safely ignore this email. Your account remains secure.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  };

  const info = await sendMailWithFallback(mailOptions);
  console.log(`[Email] Password reset email sent to ${toEmail} | MessageId: ${info.messageId}`);
  return info;
};

module.exports = { sendVerificationEmail, sendPasswordResetEmail, getFrontendUrl };

