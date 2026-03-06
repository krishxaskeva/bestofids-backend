const express = require('express');
const {
  list,
  getById,
  create,
  update,
  delete: deleteBlog,
  checkPurchase,
  purchase,
  createOrder,
  verifyPayment,
} = require('../controllers/blogController');
const { protect, optionalAuth } = require('../middlewares/authMiddleware');
const { admin } = require('../middlewares/adminMiddleware');

const router = express.Router();

router.get('/', optionalAuth, list);
router.get('/:id/check-purchase', protect, checkPurchase);
router.get('/:id', optionalAuth, getById);

router.use(protect);
router.post('/:id/create-order', createOrder);
router.post('/:id/verify-payment', verifyPayment);
router.post('/purchase', purchase);

router.use(admin);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', deleteBlog);

module.exports = router;
