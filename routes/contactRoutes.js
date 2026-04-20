const express = require('express');
const { sendInquiryEmail } = require('../services/emailService');

const router = express.Router();

const ALLOWED_TYPES = new Set(['id-opinion', 'partnership', 'contact-us', 'appointment', 'payment-link']);
const CONTACT_SEND_TIMEOUT_MS = Number(process.env.CONTACT_SEND_TIMEOUT_MS) || 15000;

router.post('/', async (req, res) => {
  try {
    const {
      name,
      email,
      subject,
      message,
      type,
      phone,
      preferredDate,
      organization,
      blogTitle,
      amount,
    } = req.body;
    const normalizedType = String(type || '').trim().toLowerCase();
    console.log('[Contact] Inquiry received at', new Date().toISOString(), 'type:', type);
    if (!name || !email || !message || !type) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }
    if (!ALLOWED_TYPES.has(normalizedType)) {
      return res.status(400).json({
        success: false,
        message: `Invalid type "${String(type)}". Allowed types: ${Array.from(ALLOWED_TYPES).join(', ')}`,
      });
    }
    const sendPromise = sendInquiryEmail(
      {
        name: String(name).trim(),
        email: String(email).trim(),
        message: String(message).trim(),
        subject: subject ? String(subject).trim() : '',
        phone: phone ? String(phone).trim() : '',
        preferredDate: preferredDate ? String(preferredDate).trim() : '',
        organization: organization ? String(organization).trim() : '',
        blogTitle: blogTitle ? String(blogTitle).trim() : '',
        amount: amount != null ? String(amount).trim() : '',
      },
      normalizedType
    );
    await Promise.race([
      sendPromise,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error(`Email send timed out after ${CONTACT_SEND_TIMEOUT_MS}ms`)), CONTACT_SEND_TIMEOUT_MS)
      ),
    ]);
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Contact/inquiry email failed:', err);
    return res.status(500).json({ success: false, message: 'Failed to send your message. Please try again later.' });
  }
});

module.exports = router;
