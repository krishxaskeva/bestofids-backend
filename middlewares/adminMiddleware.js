const protect = require('./authMiddleware');

const admin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  next();
};

const adminOnly = [protect, admin];
module.exports = { admin, adminOnly };
