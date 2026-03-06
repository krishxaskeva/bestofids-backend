const mongoose = require('mongoose');

const enrollmentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    educationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Education', required: true },
    enrollDate: { type: Date, default: Date.now },
    lastAccessedAt: { type: Date },
    progress: { type: Number, default: 0, min: 0, max: 100 },
  },
  { timestamps: true }
);

enrollmentSchema.index({ userId: 1, educationId: 1 }, { unique: true });

module.exports = mongoose.model('Enrollment', enrollmentSchema);
