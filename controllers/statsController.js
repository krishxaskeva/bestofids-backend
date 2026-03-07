const User = require('../models/User');
const Blog = require('../models/Blog');
const Education = require('../models/Education');
const Enrollment = require('../models/Enrollment');
const PatientCarePost = require('../models/PatientCarePost');
const Payment = require('../models/Payment');

exports.getStats = async (req, res) => {
  try {
    console.log('Fetching dashboard stats from database');
    const [totalUsers, totalBlogs, totalEnrollments, totalPatientCare, payments] = await Promise.all([
      User.countDocuments(),
      Blog.countDocuments({ status: 'published' }),
      Enrollment.countDocuments(),
      PatientCarePost.countDocuments({ status: 'published' }),
      Payment.find({ status: 'completed' }).select('amount'),
    ]);
    const totalRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const totalBlogsSold = await require('../models/Purchase').countDocuments({ paymentStatus: 'completed' });
    console.log('Stats fetched - users:', totalUsers, 'blogs:', totalBlogs, 'revenue:', totalRevenue);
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
  } catch (error) {
    console.error('Error in getStats (statsController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
