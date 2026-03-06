const PatientCarePost = require('../models/PatientCarePost');
const { uploadImage } = require('../services/cloudinary');

exports.getPublished = async (req, res) => {
  const posts = await PatientCarePost.find({
    status: 'published',
    showInWebsite: { $ne: false },
  })
    .sort({ publishDate: -1, createdAt: -1 })
    .lean();
  const mapped = posts.map((p) => ({
    id: p._id.toString(),
    title: p.title,
    shortDescription: p.shortDescription,
    content: p.content,
    category: p.category,
    thumbnailUrl: p.thumbnailUrl,
    publishDate: p.publishDate,
    createdAt: p.createdAt,
  }));
  res.json({ success: true, data: mapped });
};

exports.getAll = async (req, res) => {
  const posts = await PatientCarePost.find().sort({ createdAt: -1 }).lean();
  const mapped = posts.map((p) => ({
    id: p._id.toString(),
    ...p,
  }));
  res.json({ success: true, data: mapped });
};

exports.create = async (req, res) => {
  let { thumbnailUrl } = req.body;
  if (thumbnailUrl && thumbnailUrl.startsWith('data:')) {
    const url = await uploadImage(thumbnailUrl);
    if (url) thumbnailUrl = url;
  }
  const post = await PatientCarePost.create({
    ...req.body,
    thumbnailUrl,
  });
  res.status(201).json({
    success: true,
    data: { id: post._id.toString(), ...post.toObject() },
  });
};

exports.update = async (req, res) => {
  const { id } = req.params;
  let updates = { ...req.body };
  if (updates.thumbnailUrl && updates.thumbnailUrl.startsWith('data:')) {
    const url = await uploadImage(updates.thumbnailUrl);
    if (url) updates.thumbnailUrl = url;
  }
  const post = await PatientCarePost.findByIdAndUpdate(
    id,
    updates,
    { new: true, runValidators: true }
  );
  if (!post) {
    return res.status(404).json({ success: false, message: 'Post not found' });
  }
  res.json({ success: true, data: { id: post._id.toString(), ...post.toObject() } });
};

exports.delete = async (req, res) => {
  const post = await PatientCarePost.findByIdAndDelete(req.params.id);
  if (!post) {
    return res.status(404).json({ success: false, message: 'Post not found' });
  }
  res.json({ success: true, message: 'Post deleted' });
};
