const User = require('../models/User');
const { generateToken } = require('../utils/generateToken');
const { sendPasswordResetOtp } = require('../services/emailService');

const ROLE_TYPES = ['student', 'doctor', 'patient', 'health_professional'];

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const MAX_OTP_ATTEMPTS = 5;

exports.signup = async (req, res) => {
  const { name, email, password, roleType, phone } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password required' });
  }
  if (!roleType || !ROLE_TYPES.includes(roleType)) {
    return res.status(400).json({ success: false, message: 'Valid role type required (student, doctor, patient, health_professional)' });
  }
  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(400).json({ success: false, message: 'Email already registered' });
  }
  const user = await User.create({
    name: name || email.split('@')[0],
    email,
    password,
    roleType,
    phone: phone || undefined,
  });
  const token = generateToken(user._id);
  res.status(201).json({
    success: true,
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role, roleType: user.roleType, phone: user.phone },
  });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password required' });
  }
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }
  if (user.role === 'admin') {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }
  const token = generateToken(user._id);
  res.json({
    success: true,
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role, roleType: user.roleType, phone: user.phone },
  });
};

exports.adminLogin = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password required' });
  }
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ success: false, message: 'Invalid admin credentials' });
  }
  if (user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Admin access only' });
  }
  const token = generateToken(user._id);
  res.json({
    success: true,
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role, roleType: user.roleType, phone: user.phone },
  });
};

exports.getMe = async (req, res) => {
  const u = req.user.toObject ? req.user.toObject() : req.user;
  res.json({
    success: true,
    user: {
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      roleType: u.roleType,
      phone: u.phone,
      avatar: u.avatar,
      createdAt: u.createdAt,
    },
  });
};

/**
 * Forgot password: generate OTP, save to user, send email.
 * POST /api/auth/forgot-password { email }
 */
exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  if (!email || typeof email !== 'string') {
    return res.status(400).json({ success: false, message: 'Email is required' });
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user) {
    return res.status(404).json({ success: false, message: 'No account found with this email' });
  }
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  user.resetPasswordOTP = otp;
  user.resetPasswordExpire = new Date(Date.now() + OTP_EXPIRY_MS);
  user.resetPasswordAttempts = 0;
  await user.save({ validateBeforeSave: false });

  try {
    await sendPasswordResetOtp(user.email, otp);
  } catch (err) {
    user.resetPasswordOTP = undefined;
    user.resetPasswordExpire = undefined;
    user.resetPasswordAttempts = undefined;
    await user.save({ validateBeforeSave: false });
    console.error('Send OTP email error:', err);
    return res.status(500).json({ success: false, message: 'Failed to send OTP email. Please try again later.' });
  }

  res.json({ success: true, message: 'OTP sent to your email' });
};

/**
 * Verify OTP and reset password.
 * POST /api/auth/verify-reset-otp { email, otp, newPassword }
 */
exports.verifyResetOtp = async (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) {
    return res.status(400).json({ success: false, message: 'Email, OTP and new password are required' });
  }
  if (String(newPassword).length < 8) {
    return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password +resetPasswordOTP +resetPasswordExpire +resetPasswordAttempts');
  if (!user) {
    return res.status(404).json({ success: false, message: 'No account found with this email' });
  }
  if (!user.resetPasswordOTP || !user.resetPasswordExpire) {
    return res.status(400).json({ success: false, message: 'Invalid or expired OTP. Please request a new one.' });
  }
  if (user.resetPasswordExpire < new Date()) {
    user.resetPasswordOTP = undefined;
    user.resetPasswordExpire = undefined;
    user.resetPasswordAttempts = undefined;
    await user.save({ validateBeforeSave: false });
    return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new one.' });
  }
  const maxAttempts = Number(user.resetPasswordAttempts) || 0;
  if (maxAttempts >= MAX_OTP_ATTEMPTS) {
    user.resetPasswordOTP = undefined;
    user.resetPasswordExpire = undefined;
    user.resetPasswordAttempts = undefined;
    await user.save({ validateBeforeSave: false });
    return res.status(429).json({ success: false, message: 'Too many attempts. Please request a new OTP.' });
  }
  if (user.resetPasswordOTP !== String(otp).trim()) {
    user.resetPasswordAttempts = (user.resetPasswordAttempts || 0) + 1;
    await user.save({ validateBeforeSave: false });
    return res.status(400).json({ success: false, message: 'Invalid OTP' });
  }

  user.password = newPassword;
  user.resetPasswordOTP = undefined;
  user.resetPasswordExpire = undefined;
  user.resetPasswordAttempts = undefined;
  await user.save();

  res.json({ success: true, message: 'Password reset successful. Please login.' });
};
