const PatientCarePost = require('../models/PatientCarePost');
const { uploadImage } = require('../services/cloudinary');
const { createNotification } = require('../services/notificationHelper');

exports.getPublished = async (req, res) => {
  try {
    console.log('Fetching published patient care posts from database');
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
    console.log('Patient care published posts fetched, count:', mapped.length);
    res.json({ success: true, data: mapped });
  } catch (error) {
    console.error('Error in getPublished (patientCareController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.getAll = async (req, res) => {
  try {
    console.log('Fetching all patient care posts from database');
    const posts = await PatientCarePost.find().sort({ createdAt: -1 }).lean();
    const mapped = posts.map((p) => ({
      id: p._id.toString(),
      ...p,
    }));
    res.json({ success: true, data: mapped });
  } catch (error) {
    console.error('Error in getAll (patientCareController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.create = async (req, res) => {
  try {
    let { thumbnailUrl } = req.body;
    if (thumbnailUrl && thumbnailUrl.startsWith('data:')) {
      console.log('Uploading patient care thumbnail to Cloudinary');
      const url = await uploadImage(thumbnailUrl);
      if (url) {
        thumbnailUrl = url;
        console.log('Upload success, thumbnailUrl set');
      }
    }
    console.log('Saving patient care post to database');
    const post = await PatientCarePost.create({
      ...req.body,
      thumbnailUrl,
    });
    console.log('Patient care post created with id:', post._id);
    if (post.status === 'published') {
      createNotification('New patient care post published', 'patient_care_published');
    }
    res.status(201).json({
      success: true,
      data: { id: post._id.toString(), ...post.toObject() },
    });
  } catch (error) {
    console.error('Error in create (patientCareController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    let updates = { ...req.body };
    if (updates.thumbnailUrl && updates.thumbnailUrl.startsWith('data:')) {
      console.log('Uploading updated thumbnail to Cloudinary');
      const url = await uploadImage(updates.thumbnailUrl);
      if (url) updates.thumbnailUrl = url;
    }
    console.log('Updating patient care post in database, id:', id);
    const post = await PatientCarePost.findByIdAndUpdate(
      id,
      updates,
      { new: true, runValidators: true }
    );
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }
    if (updates.status === 'published') {
      createNotification('Patient care post published', 'patient_care_published');
    }
    res.json({ success: true, data: { id: post._id.toString(), ...post.toObject() } });
  } catch (error) {
    console.error('Error in update (patientCareController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.delete = async (req, res) => {
  try {
    const postId = req.params.id;
    console.log('Deleting patient care post with id:', postId);
    const post = await PatientCarePost.findByIdAndDelete(postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }
    res.json({ success: true, message: 'Post deleted' });
  } catch (error) {
    console.error('Error in delete (patientCareController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
