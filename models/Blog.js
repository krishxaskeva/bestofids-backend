const mongoose = require('mongoose');

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String }, // short description
    content: { type: String }, // rich text HTML from editor
    coverImage: { type: String }, // Cloudinary secure URL
    pdfUrl: { type: String }, // Cloudinary secure URL (resource_type: raw)
    price: { type: Number, required: true, default: 0 }, // INR
    author: { type: String },
    tags: [{ type: String }],
    status: { type: String, enum: ['draft', 'published'], default: 'published' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Blog', blogSchema);
