const Payment = require('../models/Payment');
const Purchase = require('../models/Purchase');

/** Normalize status for display */
function normalizeStatus(s) {
  if (!s || typeof s !== 'string') return '—';
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

/** Combined list: all Payment records + all completed Purchase (blog) records, sorted by date desc */
exports.list = async (req, res) => {
  const [payments, purchases] = await Promise.all([
    Payment.find().populate('userId', 'name email').sort({ createdAt: -1 }).lean(),
    Purchase.find({ paymentStatus: 'completed' })
      .populate('userId', 'name email')
      .populate('blogId', 'title')
      .sort({ purchaseDate: -1, createdAt: -1 })
      .lean(),
  ]);

  const paymentRows = payments.map((p) => ({
    id: p._id.toString(),
    type: 'payment',
    userId: p.userId?._id?.toString(),
    userName: p.userId?.name || '—',
    userEmail: p.userId?.email || '—',
    amount: p.amount,
    currency: p.currency || 'INR',
    status: normalizeStatus(p.status),
    date: p.createdAt,
    referenceId: p.referenceId,
    referenceType: p.referenceType,
    createdAt: p.createdAt,
  }));

  const purchaseRows = purchases.map((p) => ({
    id: p._id.toString(),
    type: 'blog_purchase',
    userId: p.userId?._id?.toString(),
    userName: p.userId?.name || '—',
    userEmail: p.userId?.email || '—',
    blogTitle: p.blogId?.title || '—',
    amount: p.amount ?? 0,
    currency: 'INR',
    status: 'Completed',
    date: p.purchaseDate || p.createdAt,
    razorpayPaymentId: p.razorpayPaymentId || null,
    razorpayOrderId: p.razorpayOrderId || null,
    createdAt: p.purchaseDate || p.createdAt,
  }));

  const combined = [...paymentRows, ...purchaseRows].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );
  res.json({ success: true, data: combined });
};

/** Legacy: blog purchases only (kept for backward compatibility if needed) */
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
