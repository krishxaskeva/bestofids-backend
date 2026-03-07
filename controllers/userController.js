const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const Purchase = require('../models/Purchase');

exports.list = async (req, res) => {
  try {
    console.log('Fetching all users from database');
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
    console.log('Users list fetched, count:', mapped.length);
    res.json({ success: true, data: mapped });
  } catch (error) {
    console.error('Error in list (userController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.getById = async (req, res) => {
  try {
    const userId = req.params.id;
    console.log('Fetching user with id:', userId);
    const user = await User.findById(userId).select('-password').lean();
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, data: { ...user, id: user._id.toString() } });
  } catch (error) {
    console.error('Error in getById (userController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/** Current user profile (protect only) */
exports.getProfile = async (req, res) => {
  try {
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
  } catch (error) {
    console.error('Error in getProfile (userController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/** Current user enrollments (protect only) */
exports.getUserEnrollments = async (req, res) => {
  try {
    console.log('Fetching enrollments for user:', req.user._id);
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
  } catch (error) {
    console.error('Error in getUserEnrollments (userController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/** Current user purchased blog ids and details (protect only) */
exports.getPurchasedBlogs = async (req, res) => {
  try {
    console.log('Fetching purchased blogs for user:', req.user._id);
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
  } catch (error) {
    console.error('Error in getPurchasedBlogs (userController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/** Admin: get enrollments for a specific user by id */
exports.getEnrollmentsForUser = async (req, res) => {
  try {
    const userId = req.params.id;
    console.log('Fetching enrollments for user id:', userId);
    const user = await User.findById(userId).lean();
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
  } catch (error) {
    console.error('Error in getEnrollmentsForUser (userController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/** Admin: get purchased blogs for a specific user by id */
exports.getPurchasedBlogsForUser = async (req, res) => {
  try {
    const userId = req.params.id;
    console.log('Fetching purchased blogs for user id:', userId);
    const user = await User.findById(userId).lean();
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
  } catch (error) {
    console.error('Error in getPurchasedBlogsForUser (userController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
