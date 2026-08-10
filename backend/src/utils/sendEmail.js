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
 * Send email via Brevo HTTP API (HTTPS Port 443 - Never blocked on Render/Vercel/AWS)
 */
const sendViaBrevo = async (toEmail, subject, html, fromEmail = '') => {
  const apiKey = (process.env.BREVO_API_KEY || '').trim();
  if (!apiKey) throw new Error('BREVO_API_KEY is not configured');

  const senderEmail = fromEmail || 'no-reply@maxxfit.app';

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'accept': 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'MaxxFit', email: senderEmail },
      to: [{ email: toEmail }],
      subject,
      htmlContent: html,
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || `Brevo HTTP error ${response.status}`);
  }
  return { messageId: data.messageId || 'brevo-sent' };
};

/**
 * Send email via Resend HTTP API (HTTPS Port 443 - Never blocked on Render/Vercel/AWS)
 */
const sendViaResend = async (toEmail, subject, html, fromEmail = '') => {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) throw new Error('RESEND_API_KEY is not configured');

  const fromSender = (fromEmail && !fromEmail.includes('@gmail.com'))
    ? `MaxxFit <${fromEmail}>`
    : `MaxxFit <onboarding@resend.dev>`;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromSender,
      to: [toEmail],
      subject,
      html,
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || `Resend HTTP error ${response.status}`);
  }
  return { messageId: data.id || 'resend-sent' };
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
const sendViaSmtp = async (mailOptions) => {
  const user = (process.env.EMAIL_USER || '').trim();
  if (!user) {
    throw new Error('EMAIL_USER is not configured.');
  }

  if (!mailOptions.from) {
    mailOptions.from = `"MaxxFit" <${user}>`;
  }

  try {
    const transporter = createMailTransporter(465, true);
    return await transporter.sendMail(mailOptions);
  } catch (primaryErr) {
    console.warn(`[Email:SMTP] Port 465 failed (${primaryErr.message}). Retrying port 587 STARTTLS...`);
    try {
      const fallbackTransporter = createMailTransporter(587, false);
      return await fallbackTransporter.sendMail(mailOptions);
    } catch (fallbackErr) {
      console.error(`[Email:SMTP Error] SMTP failed on ports 465 & 587:`, fallbackErr.message);
      throw fallbackErr;
    }
  }
};

/**
 * Master dispatcher: Automatically selects Brevo API, Resend API, or Nodemailer SMTP
 */
const dispatchEmail = async ({ toEmail, subject, html }) => {
  const fromEmail = (process.env.EMAIL_USER || '').trim();
  const errors = [];

  // 1. Try Brevo HTTP API (Port 443 HTTPS - Works 100% on Render/Vercel)
  if (process.env.BREVO_API_KEY) {
    try {
      const res = await sendViaBrevo(toEmail, subject, html, fromEmail);
      console.log(`[Email] Dispatched via Brevo API to ${toEmail} | MessageId: ${res.messageId}`);
      return res;
    } catch (err) {
      console.warn(`[Email:Brevo Error] ${err.message}`);
      errors.push(`Brevo: ${err.message}`);
    }
  }

  // 2. Try Resend HTTP API (Port 443 HTTPS - Works 100% on Render/Vercel)
  if (process.env.RESEND_API_KEY) {
    try {
      const res = await sendViaResend(toEmail, subject, html, fromEmail);
      console.log(`[Email] Dispatched via Resend API to ${toEmail} | MessageId: ${res.messageId}`);
      return res;
    } catch (err) {
      console.warn(`[Email:Resend Error] ${err.message}`);
      errors.push(`Resend: ${err.message}`);
    }
  }

  // 3. Try Nodemailer SMTP (Port 465 / 587)
  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    try {
      const res = await sendViaSmtp({
        from: `"MaxxFit" <${fromEmail}>`,
        to: toEmail,
        subject,
        html,
      });
      console.log(`[Email] Dispatched via SMTP to ${toEmail} | MessageId: ${res.messageId}`);
      return res;
    } catch (err) {
      console.warn(`[Email:SMTP Error] ${err.message}`);
      errors.push(`SMTP: ${err.message}`);
    }
  }

  if (errors.length === 0) {
    throw new Error('No email provider configured. Please set BREVO_API_KEY, RESEND_API_KEY, or EMAIL_USER/EMAIL_PASS in environment variables.');
  }

  throw new Error(`Email delivery failed: ${errors.join(' | ')}`);
};

const sendVerificationEmail = async (toEmail, token, req = null) => {
  const frontendUrl = getFrontendUrl(req);
  const verifyUrl = `${frontendUrl}/verify-email?token=${token}`;

  const html = `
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
  `;

  return await dispatchEmail({
    toEmail,
    subject: 'Verify your MaxxFit account',
    html,
  });
};

const sendPasswordResetEmail = async (toEmail, token, req = null) => {
  const frontendUrl = getFrontendUrl(req);
  const resetUrl = `${frontendUrl}/reset-password?token=${token}`;

  const html = `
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
  `;

  return await dispatchEmail({
    toEmail,
    subject: 'Reset your MaxxFit password',
    html,
  });
};

module.exports = { sendVerificationEmail, sendPasswordResetEmail, getFrontendUrl };


