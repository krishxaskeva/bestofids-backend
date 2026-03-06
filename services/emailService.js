const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_PORT === '465',
  auth: {
    user: process.env.SMTP_EMAIL,
    pass: process.env.SMTP_PASSWORD,
  },
});

const FROM = process.env.SMTP_FROM || process.env.SMTP_EMAIL || 'noreply@bestofids.com';

/**
 * Send OTP email for password reset.
 * @param {string} to - Recipient email
 * @param {string} otp - 6-digit OTP
 * @returns {Promise<void>}
 */
async function sendPasswordResetOtp(to, otp) {
  const subject = 'Best of IDS Password Reset OTP';
  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 480px; margin: 0 auto;">
  <p>Hello,</p>
  <p>Your OTP for resetting your password is:</p>
  <p style="font-size: 24px; font-weight: bold; letter-spacing: 4px; margin: 20px 0;">${otp}</p>
  <p>This OTP is valid for 10 minutes.</p>
  <p>If you did not request this, please ignore this email.</p>
  <p style="margin-top: 32px;">Best of IDS Team</p>
</body>
</html>
  `.trim();

  const text = `Hello,\n\nYour OTP for resetting your password is: ${otp}\n\nThis OTP is valid for 10 minutes.\n\nBest of IDS Team`;

  await transporter.sendMail({
    from: FROM,
    to,
    subject,
    text,
    html,
  });
}

module.exports = { sendPasswordResetOtp };
