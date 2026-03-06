const mongoose = require('mongoose');

const educationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String },
    thumbnail: { type: String },
    contentLink: { type: String },
    category: { type: String, enum: ['course', 'webinar', 'podcast', 'infographic'], required: true },
    // Course-specific
    level: { type: String, enum: ['beginner', 'intermediate', 'advanced'] },
    duration: { type: String },
    cmeCredits: { type: Number },
    // Webinar-specific
    speakerName: { type: String },
    speakerTitle: { type: String },
    type: { type: String, enum: ['live', 'recording'] },
    platform: { type: String, enum: ['zoom', 'google_meet', 'microsoft_teams', 'youtube_live', 'other'] },
    scheduledAt: { type: Date },
    // Infographic-specific: contentLink = full image URL, previewThumbnail = teaser
    previewThumbnail: { type: String },
    categoryTag: { type: String, enum: ['diagnostic_pathway', 'treatment_algorithm', 'infection_prevention'] },
    // Podcast-specific
    mediaType: { type: String, enum: ['audio', 'video'] },
    podcastPlatform: { type: String, enum: ['spotify', 'apple_podcasts', 'youtube', 'soundcloud', 'direct_upload', 'other'] },
    episodeNumber: { type: Number },
    topicTag: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Education', educationSchema);
