const express = require('express');
const { signup, login, adminLogin, getMe, forgotPassword, verifyResetOtp } = require('../controllers/authController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.post('/signup', signup);
router.post('/login', login);
router.post('/admin/login', adminLogin);
router.post('/forgot-password', forgotPassword);
router.post('/verify-reset-otp', verifyResetOtp);
router.get('/me', protect, getMe);

module.exports = router;
