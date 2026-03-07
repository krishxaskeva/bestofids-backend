const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    message: { type: String, required: true },
    eventType: {
      type: String,
      enum: ['user_registered', 'blog_purchase', 'education_enrollment', 'patient_care_published', 'blog_published'],
      required: true,
    },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ read: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
