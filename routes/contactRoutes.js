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
    return res.status(500).json({ success: false });
  }
});

module.exports = router;
