const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }
    req.user = user;
    if (process.env.NODE_ENV !== 'production') {
      console.log('JWT verified for user:', req.user._id?.toString?.() || req.user.id);
    }
    next();
  } catch (err) {
    console.error('Error in protect (authMiddleware):', err.message);
    console.error(err.stack);
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

/** Optional: set req.user if valid token present, do not 401 if missing */
const optionalAuth = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (user) {
      req.user = user;
      if (process.env.NODE_ENV !== 'production') {
        console.log('OptionalAuth: JWT verified for user:', user._id?.toString?.() || user.id);
      }
    }
  } catch (err) {
    console.error('OptionalAuth token verification failed:', err.message);
  }
  next();
};

module.exports = { protect, optionalAuth };
