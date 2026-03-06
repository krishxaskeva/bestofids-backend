const mongoose = require('mongoose');

const patientCarePostSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    shortDescription: { type: String, required: true },
    content: { type: String, required: true },
    category: { type: String, required: true },
    thumbnailUrl: { type: String },
    publishDate: { type: Date },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    showInWebsite: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PatientCarePost', patientCarePostSchema);
