const express = require('express');
const { sendInquiryEmail } = require('../services/emailService');

const router = express.Router();

const SUBJECT_BY_TYPE = {
  'id-opinion': 'New ID Opinion Request',
  partnership: 'New Partnership Inquiry',
};

router.post('/', async (req, res) => {
  try {
    const { name, email, message, type } = req.body;
    console.log('[Contact] Inquiry received at', new Date().toISOString(), 'type:', type);
    if (!name || !email || !message || !type) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }
    const subject = SUBJECT_BY_TYPE[type];
    if (!subject) {
      return res.status(400).json({ success: false, message: 'Invalid type' });
    }
    await sendInquiryEmail(
      String(name).trim(),
      String(email).trim(),
      String(message).trim(),
      subject
    );
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Contact/inquiry email failed:', err);
    return res.status(500).json({ success: false, message: 'Failed to send your message. Please try again later.' });
  }
});

module.exports = router;
