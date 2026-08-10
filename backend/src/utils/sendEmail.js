const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendVerificationEmail = async (toEmail, token) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const verifyUrl = `${frontendUrl}/verify-email?token=${token}`;

  const mailOptions = {
    from: `"MaxxFit" <${process.env.EMAIL_USER}>`,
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

  const info = await transporter.sendMail(mailOptions);
  console.log(`[Email] Verification email sent to ${toEmail} | MessageId: ${info.messageId}`);
  return info;
};

const sendPasswordResetEmail = async (toEmail, token) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const resetUrl = `${frontendUrl}/reset-password?token=${token}`;

  const mailOptions = {
    from: `"MaxxFit" <${process.env.EMAIL_USER}>`,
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

  const info = await transporter.sendMail(mailOptions);
  console.log(`[Email] Password reset email sent to ${toEmail} | MessageId: ${info.messageId}`);
  return info;
};

module.exports = { sendVerificationEmail, sendPasswordResetEmail };

