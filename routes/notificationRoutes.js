const express = require('express');
const { list, unreadCount, markAllRead } = require('../controllers/notificationController');
const { protect } = require('../middlewares/authMiddleware');
const { admin } = require('../middlewares/adminMiddleware');

const router = express.Router();
router.use(protect);
router.use(admin);

router.get('/', list);
router.get('/unread-count', unreadCount);
router.post('/mark-all-read', markAllRead);

module.exports = router;
