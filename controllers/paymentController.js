const Payment = require('../models/Payment');
const Purchase = require('../models/Purchase');

exports.list = async (req, res) => {
  const payments = await Payment.find()
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
    .lean();
  const mapped = payments.map((p) => ({
    id: p._id.toString(),
    userId: p.userId?._id?.toString(),
    userName: p.userId?.name,
    userEmail: p.userId?.email,
    amount: p.amount,
    currency: p.currency,
    status: p.status,
    type: p.type,
    referenceId: p.referenceId,
    createdAt: p.createdAt,
  }));
  res.json({ success: true, data: mapped });
};

/** Blog purchases for admin: user name, email, blog title, amount, razorpay payment id, date */
exports.listBlogPurchases = async (req, res) => {
  const purchases = await Purchase.find({ paymentStatus: 'completed' })
    .populate('userId', 'name email')
    .populate('blogId', 'title')
    .sort({ purchaseDate: -1 })
    .lean();
  const mapped = purchases.map((p) => ({
    id: p._id.toString(),
    userName: p.userId?.name || '—',
    userEmail: p.userId?.email || '—',
    blogTitle: p.blogId?.title || '—',
    amount: p.amount ?? p.price,
    razorpayPaymentId: p.razorpayPaymentId || '—',
    purchaseDate: p.purchaseDate || p.createdAt,
  }));
  res.json({ success: true, data: mapped });
};

exports.myPayments = async (req, res) => {
  const payments = await Payment.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, data: payments.map((p) => ({ ...p, id: p._id.toString() })) });
};
