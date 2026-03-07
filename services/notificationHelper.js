const Notification = require('../models/Notification');

/**
 * Create an admin notification (non-blocking). Use after the main action succeeds.
 * @param {string} message - Display message
 * @param {string} eventType - user_registered | blog_purchase | education_enrollment | patient_care_published | blog_published
 */
async function createNotification(message, eventType) {
  try {
    await Notification.create({ message, eventType, read: false });
  } catch (err) {
    console.error('Failed to create notification:', err.message);
  }
}

module.exports = { createNotification };
