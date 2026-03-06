const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const Purchase = require('../models/Purchase');

exports.list = async (req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 }).lean();
  const mapped = users.map((u) => ({
    id: u._id.toString(),
    name: u.name,
    email: u.email,
    role: u.role,
    roleType: u.roleType,
    phone: u.phone,
    createdAt: u.createdAt,
  }));
  res.json({ success: true, data: mapped });
};

exports.getById = async (req, res) => {
  const user = await User.findById(req.params.id).select('-password').lean();
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }
  res.json({ success: true, data: { ...user, id: user._id.toString() } });
};

/** Current user profile (protect only) */
exports.getProfile = async (req, res) => {
  const u = req.user.toObject ? req.user.toObject() : { ...req.user };
  const id = u._id?.toString?.() || u._id;
  res.json({
    success: true,
    data: {
      id,
      name: u.name,
      email: u.email,
      role: u.role,
      roleType: u.roleType,
      phone: u.phone,
      createdAt: u.createdAt,
    },
  });
};

/** Current user enrollments (protect only) */
exports.getUserEnrollments = async (req, res) => {
  const enrollments = await Enrollment.find({ userId: req.user._id })
    .populate('educationId', 'title description thumbnail contentLink category')
    .sort({ enrollDate: -1 })
    .lean();
  const mapped = enrollments.map((e) => ({
    id: e._id.toString(),
    educationId: e.educationId?._id?.toString(),
    title: e.educationId?.title,
    description: e.educationId?.description,
    thumbnail: e.educationId?.thumbnail,
    contentLink: e.educationId?.contentLink,
    category: e.educationId?.category,
    enrollDate: e.enrollDate,
  }));
  res.json({ success: true, data: mapped });
};

/** Current user purchased blog ids and details (protect only) */
exports.getPurchasedBlogs = async (req, res) => {
  const purchases = await Purchase.find({ userId: req.user._id, paymentStatus: 'completed' })
    .populate('blogId', 'title description coverImage price author pdfUrl')
    .sort({ purchaseDate: -1 })
    .lean();
  const mapped = purchases.map((p) => ({
    id: p._id.toString(),
    blogId: p.blogId?._id?.toString(),
    title: p.blogId?.title,
    description: p.blogId?.description,
    coverImage: p.blogId?.coverImage,
    author: p.blogId?.author,
    pdfUrl: p.blogId?.pdfUrl,
    amount: p.amount ?? p.price,
    purchaseDate: p.purchaseDate,
  }));
  res.json({ success: true, data: mapped });
};

/** Admin: get enrollments for a specific user by id */
exports.getEnrollmentsForUser = async (req, res) => {
  const user = await User.findById(req.params.id).lean();
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }
  const enrollments = await Enrollment.find({ userId: req.params.id })
    .populate('educationId', 'title description thumbnail contentLink category')
    .sort({ enrollDate: -1 })
    .lean();
  const mapped = enrollments.map((e) => ({
    id: e._id.toString(),
    educationId: e.educationId?._id?.toString(),
    title: e.educationId?.title,
    category: e.educationId?.category,
    enrollDate: e.enrollDate,
  }));
  res.json({ success: true, data: mapped });
};

/** Admin: get purchased blogs for a specific user by id */
exports.getPurchasedBlogsForUser = async (req, res) => {
  const user = await User.findById(req.params.id).lean();
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }
  const purchases = await Purchase.find({ userId: req.params.id, paymentStatus: 'completed' })
    .populate('blogId', 'title author price')
    .sort({ purchaseDate: -1 })
    .lean();
  const mapped = purchases.map((p) => ({
    id: p._id.toString(),
    blogId: p.blogId?._id?.toString(),
    title: p.blogId?.title,
    author: p.blogId?.author,
    amount: p.amount ?? p.price,
    purchaseDate: p.purchaseDate,
  }));
  res.json({ success: true, data: mapped });
};
