const express = require('express');
const { list, myPayments, listBlogPurchases } = require('../controllers/paymentController');
const { protect } = require('../middlewares/authMiddleware');
const { admin } = require('../middlewares/adminMiddleware');

const router = express.Router();

router.use(protect);
router.get('/my', myPayments);

router.use(admin);
router.get('/', list);
router.get('/blog-purchases', listBlogPurchases);

module.exports = router;
