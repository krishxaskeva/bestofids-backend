const express = require('express');
const { sendInquiryEmail } = require('../services/emailService');

const router = express.Router();

const ALLOWED_TYPES = new Set(['id-opinion', 'partnership', 'contact-us', 'appointment', 'payment-link']);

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
    console.log('[Contact] Inquiry received at', new Date().toISOString(), 'type:', type);
    if (!name || !email || !message || !type) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }
    if (!ALLOWED_TYPES.has(type)) {
      return res.status(400).json({ success: false, message: 'Invalid type' });
    }
    await sendInquiryEmail(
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
      type
    );
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Contact/inquiry email failed:', err);
    return res.status(500).json({ success: false, message: 'Failed to send your message. Please try again later.' });
  }
});

module.exports = router;
