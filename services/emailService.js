const nodemailer = require('nodemailer');

const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
const smtpPort = Number(process.env.SMTP_PORT) || 587;
const smtpUser = process.env.SMTP_USER || process.env.SMTP_EMAIL;
const smtpPass = process.env.SMTP_PASS || process.env.SMTP_PASSWORD;

const transporter = nodemailer.createTransport({
  host: smtpHost,
  port: smtpPort,
  secure: process.env.SMTP_PORT === '465',
  // Prevent hanging SMTP calls that lead to gateway 504 timeouts.
  connectionTimeout: Number(process.env.SMTP_CONNECTION_TIMEOUT_MS) || 10000,
  greetingTimeout: Number(process.env.SMTP_GREETING_TIMEOUT_MS) || 10000,
  socketTimeout: Number(process.env.SMTP_SOCKET_TIMEOUT_MS) || 15000,
  auth: {
    user: smtpUser,
    pass: smtpPass,
  },
});

if (smtpUser && smtpPass) {
  console.log('[SMTP] Configured — host:', smtpHost, 'port:', smtpPort, 'user:', smtpUser);
} else {
  console.warn('[SMTP] Not configured — SMTP_USER/SMTP_EMAIL or SMTP_PASS/SMTP_PASSWORD missing. Password reset and contact emails will fail.');
}

const FROM = process.env.SMTP_FROM || process.env.SMTP_EMAIL || process.env.SMTP_USER || 'noreply@bestofids.com';

const INQUIRY_TO = 'bestof.ids30@gmail.com';
const DEFAULT_FORM_RECEIVER_PLACEHOLDERS = new Set(['admin@gmail.com', 'admin@example.com', '']);

function resolveFormRecipient() {
  // Dedicated receiver for website form submissions.
  // Do NOT use ADMIN_EMAIL here (that can be reserved for panel login identity).
  const configured = String(process.env.FORM_RECEIVER_EMAIL || process.env.CONTACT_RECEIVER_EMAIL || '').trim();
  if (!configured || DEFAULT_FORM_RECEIVER_PLACEHOLDERS.has(configured.toLowerCase())) {
    return INQUIRY_TO;
  }
  return configured;
}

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

function escapeHtml(value) {
  return String(value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function asHtmlLines(value) {
  return escapeHtml(value).replace(/\r?\n/g, '<br />');
}

function generateEmailTemplate(data, type) {
  const submittedAt = new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    hour12: true,
  });

  const typeConfig = {
    appointment: {
      title: 'New Appointment Request',
      intro: 'You have received a new request from Best of IDs website.',
      fields: [
        ['Name', data.name],
        ['Email', data.email],
        ['Phone', data.phone || 'N/A'],
        ['Preferred Date', data.preferredDate || 'N/A'],
      ],
    },
    'contact-us': {
      title: 'New Contact Inquiry',
      intro: 'You have received a new request from Best of IDs website.',
      fields: [
        ['Name', data.name],
        ['Email', data.email],
        ['Subject', data.subject || 'General Inquiry'],
      ],
    },
    partnership: {
      title: 'New Partnership Inquiry',
      intro: 'You have received a new request from Best of IDs website.',
      fields: [
        ['Name', data.name],
        ['Email', data.email],
        ['Organization', data.organization || 'N/A'],
      ],
    },
    'payment-link': {
      title: 'New Payment Link Request',
      intro: 'You have received a new payment link request from Best of IDs website.',
      fields: [
        ['Name', data.name],
        ['Email', data.email],
        ['Phone', data.phone || 'N/A'],
        ['Blog Title', data.blogTitle || 'N/A'],
        ['Amount', data.amount ? `₹${data.amount}` : 'N/A'],
      ],
    },
    'id-opinion': {
      title: 'New ID Opinion Request',
      intro: 'You have received a new request from Best of IDs website.',
      fields: [
        ['Name', data.name],
        ['Email', data.email],
      ],
    },
  };

  const cfg = typeConfig[type] || typeConfig['contact-us'];
  const rows = [
    ...cfg.fields,
    ['Date', submittedAt],
  ]
    .map(
      ([label, value]) => `
      <tr>
        <td style="padding:8px 0; font-weight:bold; color:#1f2937; width:150px; vertical-align:top;">${escapeHtml(label)}:</td>
        <td style="padding:8px 0; color:#374151; vertical-align:top;">${escapeHtml(value)}</td>
      </tr>`
    )
    .join('');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(cfg.title)}</title>
</head>
<body style="margin:0; padding:0;">
  <div style="font-family:Arial, sans-serif; padding:20px; background-color:#f6f8fb;">
    <div style="max-width:600px; margin:auto; background:#ffffff; border-radius:10px; padding:24px; border:1px solid #e5e7eb;">
      <h2 style="color:#0f766e; margin:0 0 10px 0; font-size:24px;">${escapeHtml(cfg.title)}</h2>
      <p style="color:#555; margin:0 0 20px 0; line-height:1.6;">
        ${escapeHtml(cfg.intro)}
      </p>
      <hr style="border:none; border-top:1px solid #eee;" />
      <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%; margin-top:20px; border-collapse:collapse;">
        ${rows}
      </table>
      <div style="margin-top:20px;">
        <p style="font-weight:bold; margin:0 0 8px 0; color:#1f2937;">Message:</p>
        <div style="background:#f9fafb; padding:12px; border-radius:6px; border:1px solid #e5e7eb; color:#374151; line-height:1.6;">
          ${asHtmlLines(data.message || '')}
        </div>
      </div>
      <hr style="margin:24px 0; border:none; border-top:1px solid #eee;" />
      <p style="font-size:12px; color:#888; margin:0;">
        This email was sent from Best of IDs website contact form.
      </p>
    </div>
  </div>
</body>
</html>`.trim();
}

async function sendInquiryEmail(data, type) {
  const titleByType = {
    appointment: 'Appointment',
    'contact-us': 'Contact',
    partnership: 'Partnership',
    'payment-link': 'Payment Link',
    'id-opinion': 'ID Opinion',
  };
  const prettyType = titleByType[type] || 'Contact';
  const subject = `New ${prettyType} Request`;
  const submittedAt = new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    hour12: true,
  });
  const text = [
    `${subject}`,
    ''.padEnd(subject.length, '='),
    '',
    `Name: ${data.name || 'N/A'}`,
    `Email: ${data.email || 'N/A'}`,
    data.phone ? `Phone: ${data.phone}` : null,
    data.preferredDate ? `Preferred Date: ${data.preferredDate}` : null,
    data.subject ? `Subject: ${data.subject}` : null,
    data.organization ? `Organization: ${data.organization}` : null,
    data.blogTitle ? `Blog Title: ${data.blogTitle}` : null,
    data.amount ? `Amount: ₹${data.amount}` : null,
    `Date: ${submittedAt}`,
    '',
    'Message:',
    `${data.message || ''}`,
    '',
    'This email was sent from Best of IDs website contact form.',
  ].filter(Boolean).join('\n');

  const formRecipient = resolveFormRecipient();
  try {
    const info = await transporter.sendMail({
      from: `"Best of IDs" <${FROM}>`,
      to: formRecipient,
      replyTo: data.email || undefined,
      subject,
      text,
      html: generateEmailTemplate(data, type),
    });
    console.log('[SMTP] Inquiry email sent:', {
      type,
      to: formRecipient,
      messageId: info?.messageId || 'n/a',
      accepted: info?.accepted || [],
      rejected: info?.rejected || [],
    });
  } catch (err) {
    console.error('[SMTP] Inquiry email send failed:', {
      type,
      to: formRecipient,
      message: err?.message,
      code: err?.code,
      response: err?.response,
    });
    throw err;
  }
}

/**
 * Verify SMTP connection (call on startup to confirm email is working).
 * @returns {Promise<void>}
 */
async function verifyEmailConnection() {
  if (!smtpUser || !smtpPass) {
    console.log('[SMTP] Skip verify — not configured');
    return;
  }
  try {
    await transporter.verify();
    console.log('[SMTP] Connection verified — ready to send mail');
  } catch (err) {
    console.error('[SMTP] Connection verify failed:', err.message);
  }
}

module.exports = { sendPasswordResetOtp, sendInquiryEmail, verifyEmailConnection, generateEmailTemplate };
