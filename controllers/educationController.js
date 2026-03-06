const Education = require('../models/Education');
const Enrollment = require('../models/Enrollment');

function mapEducation(e, options = {}) {
  const { hideContentLink } = options;
  const out = {
    id: e._id.toString(),
    title: e.title,
    description: e.description,
    thumbnail: e.thumbnail,
    contentLink: hideContentLink ? undefined : e.contentLink,
    category: e.category,
    level: e.level,
    duration: e.duration,
    cmeCredits: e.cmeCredits,
    speakerName: e.speakerName,
    speakerTitle: e.speakerTitle,
    type: e.type,
    platform: e.platform,
    scheduledAt: e.scheduledAt,
    previewThumbnail: e.previewThumbnail,
    categoryTag: e.categoryTag,
    mediaType: e.mediaType,
    podcastPlatform: e.podcastPlatform,
    episodeNumber: e.episodeNumber,
    topicTag: e.topicTag,
    createdAt: e.createdAt,
  };
  if (e.category === 'infographic' && hideContentLink) {
    out.previewThumbnail = e.previewThumbnail || e.thumbnail;
  }
  return out;
}

exports.list = async (req, res) => {
  const { category } = req.query;
  const filter = {};
  if (category) filter.category = category;
  const list = await Education.find(filter).sort({ createdAt: -1 }).lean();
  const isAdmin = req.user?.role === 'admin';
  if (!isAdmin && list.length > 0) {
    const enrolledSet = req.user
      ? await Enrollment.find({
          userId: req.user._id,
          educationId: { $in: list.map((i) => i._id) },
        })
        .lean()
        .then((rows) => new Set(rows.map((r) => r.educationId.toString())))
      : new Set();
    const hideContentLink = (item) => !enrolledSet.has(item._id.toString());
    return res.json({
      success: true,
      data: list.map((e) => mapEducation(e, { hideContentLink: hideContentLink(e) })),
    });
  }
  res.json({ success: true, data: list.map((e) => mapEducation(e)) });
};

exports.getById = async (req, res) => {
  const edu = await Education.findById(req.params.id).lean();
  if (!edu) {
    return res.status(404).json({ success: false, message: 'Content not found' });
  }
  const isAdmin = req.user?.role === 'admin';
  let hideContentLink = false;
  if (!isAdmin) {
    if (req.user) {
      const enrolled = await Enrollment.exists({
        userId: req.user._id,
        educationId: edu._id,
      });
      hideContentLink = !enrolled;
    } else {
      hideContentLink = true;
    }
  }
  res.json({ success: true, data: mapEducation(edu, { hideContentLink }) });
};

exports.create = async (req, res) => {
  const edu = await Education.create(req.body);
  res.status(201).json({
    success: true,
    data: mapEducation(edu.toObject()),
  });
};

exports.update = async (req, res) => {
  const edu = await Education.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  ).lean();
  if (!edu) {
    return res.status(404).json({ success: false, message: 'Content not found' });
  }
  res.json({ success: true, data: mapEducation(edu) });
};

exports.delete = async (req, res) => {
  const edu = await Education.findByIdAndDelete(req.params.id);
  if (!edu) {
    return res.status(404).json({ success: false, message: 'Content not found' });
  }
  res.json({ success: true, message: 'Deleted' });
};

exports.enroll = async (req, res) => {
  const { educationId } = req.body;
  if (!educationId) {
    return res.status(400).json({ success: false, message: 'educationId required' });
  }
  const education = await Education.findById(educationId);
  if (!education) {
    return res.status(404).json({ success: false, message: 'Content not found' });
  }
  const existing = await Enrollment.findOne({
    userId: req.user._id,
    educationId,
  });
  if (existing) {
    return res.json({
      success: true,
      message: 'Already enrolled',
      enrollmentId: existing._id.toString(),
      data: {
        enrollmentId: existing._id.toString(),
        lastAccessedAt: existing.lastAccessedAt,
        progress: existing.progress != null ? existing.progress : 0,
      },
    });
  }
  const enrollment = await Enrollment.create({
    userId: req.user._id,
    educationId,
  });
  res.status(201).json({
    success: true,
    data: {
      enrollmentId: enrollment._id.toString(),
      lastAccessedAt: enrollment.lastAccessedAt,
      progress: enrollment.progress != null ? enrollment.progress : 0,
    },
    message: 'Enrolled successfully',
  });
};

exports.myEnrollments = async (req, res) => {
  const enrollments = await Enrollment.find({ userId: req.user._id })
    .populate('educationId')
    .sort({ enrollDate: -1 })
    .lean();
  const mapped = enrollments
    .filter((e) => e.educationId)
    .map((e) => ({
      id: e._id.toString(),
      educationId: e.educationId._id.toString(),
      title: e.educationId.title,
      description: e.educationId.description,
      thumbnail: e.educationId.thumbnail,
      contentLink: e.educationId.contentLink,
      category: e.educationId.category,
      level: e.educationId.level,
      duration: e.educationId.duration,
      cmeCredits: e.educationId.cmeCredits,
      speakerName: e.educationId.speakerName,
      scheduledAt: e.educationId.scheduledAt,
      type: e.educationId.type,
      platform: e.educationId.platform,
      mediaType: e.educationId.mediaType,
      episodeNumber: e.educationId.episodeNumber,
      durationMinutes: e.educationId.duration,
      categoryTag: e.educationId.categoryTag,
      topicTag: e.educationId.topicTag,
      podcastPlatform: e.educationId.podcastPlatform,
      previewThumbnail: e.educationId.previewThumbnail,
      enrollDate: e.enrollDate,
      lastAccessedAt: e.lastAccessedAt,
      progress: e.progress != null ? e.progress : 0,
    }));
  res.json({ success: true, data: mapped });
};

exports.checkEnrolled = async (req, res) => {
  const enrolled = await Enrollment.exists({
    userId: req.user._id,
    educationId: req.params.id,
  });
  res.json({ success: true, enrolled: !!enrolled });
};

/** Log access and optionally update progress (for courses). Requires auth. */
exports.updateAccess = async (req, res) => {
  const { id } = req.params;
  const { progress } = req.body || {};
  const enrollment = await Enrollment.findOne({
    userId: req.user._id,
    educationId: id,
  });
  if (!enrollment) {
    return res.status(404).json({ success: false, message: 'Enrollment not found' });
  }
  enrollment.lastAccessedAt = new Date();
  if (typeof progress === 'number' && progress >= 0 && progress <= 100) {
    enrollment.progress = progress;
  }
  await enrollment.save();
  res.json({
    success: true,
    data: {
      lastAccessedAt: enrollment.lastAccessedAt,
      progress: enrollment.progress != null ? enrollment.progress : 0,
    },
  });
};

/** Admin: list all enrollments */
exports.getEnrollments = async (req, res) => {
  const enrollments = await Enrollment.find()
    .populate('userId', 'name email roleType')
    .populate('educationId', 'title description category')
    .sort({ enrollDate: -1 })
    .lean();
  const mapped = enrollments.map((e) => ({
    id: e._id.toString(),
    userId: e.userId?._id?.toString(),
    userName: e.userId?.name,
    userEmail: e.userId?.email,
    educationId: e.educationId?._id?.toString(),
    educationTitle: e.educationId?.title,
    enrollDate: e.enrollDate,
  }));
  res.json({ success: true, data: mapped });
};
