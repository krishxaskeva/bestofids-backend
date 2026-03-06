const User = require('../models/User');
const Blog = require('../models/Blog');
const Education = require('../models/Education');
const Enrollment = require('../models/Enrollment');
const PatientCarePost = require('../models/PatientCarePost');
const Payment = require('../models/Payment');

exports.getStats = async (req, res) => {
  const [totalUsers, totalBlogs, totalEnrollments, totalPatientCare, payments] = await Promise.all([
    User.countDocuments(),
    Blog.countDocuments({ status: 'published' }),
    Enrollment.countDocuments(),
    PatientCarePost.countDocuments({ status: 'published' }),
    Payment.find({ status: 'completed' }).select('amount'),
  ]);
  const totalRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalBlogsSold = await require('../models/Purchase').countDocuments({ paymentStatus: 'completed' });
  res.json({
    success: true,
    data: {
      totalUsers,
      totalBlogs,
      totalBlogsSold,
      totalEnrollments,
      totalPatientCare,
      totalRevenue,
    },
  });
};
