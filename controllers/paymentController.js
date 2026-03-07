const Payment = require('../models/Payment');
const Purchase = require('../models/Purchase');

/** Normalize status for display */
function normalizeStatus(s) {
  if (!s || typeof s !== 'string') return '—';
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

/** Combined list: all Payment records + all completed Purchase (blog) records, sorted by date desc */
exports.list = async (req, res) => {
  try {
    console.log('Fetching payments and purchases from database');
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
  console.log('Payments list fetched, total rows:', combined.length);
  res.json({ success: true, data: combined });
  } catch (error) {
    console.error('Error in list (paymentController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/** Legacy: blog purchases only (kept for backward compatibility if needed) */
exports.listBlogPurchases = async (req, res) => {
  try {
    console.log('Fetching blog purchases from database');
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
  } catch (error) {
    console.error('Error in listBlogPurchases (paymentController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.myPayments = async (req, res) => {
  try {
    console.log('Fetching my payments for user:', req.user._id);
    const payments = await Payment.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: payments.map((p) => ({ ...p, id: p._id.toString() })) });
  } catch (error) {
    console.error('Error in myPayments (paymentController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
