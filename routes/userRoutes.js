const express = require('express');
const { list, getById, getProfile, getUserEnrollments, getPurchasedBlogs, getEnrollmentsForUser, getPurchasedBlogsForUser } = require('../controllers/userController');
const { protect } = require('../middlewares/authMiddleware');
const { admin } = require('../middlewares/adminMiddleware');

const router = express.Router();

router.use(protect);
router.get('/profile', getProfile);
router.get('/me/enrollments', getUserEnrollments);
router.get('/me/purchased-blogs', getPurchasedBlogs);

router.use(admin);
router.get('/', list);
router.get('/:id/enrollments', getEnrollmentsForUser);
router.get('/:id/purchased-blogs', getPurchasedBlogsForUser);
router.get('/:id', getById);

module.exports = router;
