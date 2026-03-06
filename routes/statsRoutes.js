const express = require('express');
const { getStats } = require('../controllers/statsController');
const { protect } = require('../middlewares/authMiddleware');
const { admin } = require('../middlewares/adminMiddleware');

const router = express.Router();
router.get('/', protect, admin, getStats);
router.get('/dashboard', protect, admin, getStats);

module.exports = router;
