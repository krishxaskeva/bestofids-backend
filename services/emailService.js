const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_PORT === '465',
  auth: {
    user: process.env.SMTP_USER || process.env.SMTP_EMAIL,
    pass: process.env.SMTP_PASS || process.env.SMTP_PASSWORD,
  },
});

const FROM = process.env.SMTP_FROM || process.env.SMTP_EMAIL || process.env.SMTP_USER || 'noreply@bestofids.com';

const INQUIRY_TO = 'bestof.ids30@gmail.com';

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

/**
 * Send inquiry/contact form email (ID opinion request or partnership).
 * @param {string} name - Sender name
 * @param {string} email - Sender email (used as reply-to)
 * @param {string} message - Message body
 * @param {string} subject - Email subject (e.g. "New ID Opinion Request" or "New Partnership Inquiry")
 * @returns {Promise<void>}
 */
async function sendInquiryEmail(name, email, message, subject) {
  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 560px; margin: 0 auto;">
  <p><strong>From:</strong> ${name} &lt;${email}&gt;</p>
  <p><strong>Message:</strong></p>
  <p style="white-space: pre-wrap;">${message.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>
  <p style="margin-top: 24px; color: #666; font-size: 0.9em;">Sent via Best of IDS website contact form.</p>
</body>
</html>
  `.trim();

  const text = `From: ${name} <${email}>\n\nMessage:\n\n${message}\n\n---\nSent via Best of IDS website contact form.`;

  await transporter.sendMail({
    from: FROM,
    to: INQUIRY_TO,
    replyTo: email,
    subject,
    text,
    html,
  });
}

module.exports = { sendPasswordResetOtp, sendInquiryEmail };
