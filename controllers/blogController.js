const Blog = require('../models/Blog');
const Purchase = require('../models/Purchase');
const crypto = require('crypto');
const { uploadImage } = require('../services/cloudinary');
const { razorpay } = require('../services/paymentService');

exports.list = async (req, res) => {
  const { status } = req.query;
  const filter = {};
  const isAdmin = req.user?.role === 'admin';
  if (!isAdmin || status !== 'all') {
    filter.status = 'published';
  }
  const blogs = await Blog.find(filter).sort({ createdAt: -1 }).lean();
  const mapped = blogs.map((b) => {
    const out = {
      id: b._id.toString(),
      title: b.title,
      description: b.description,
      coverImage: b.coverImage,
      price: b.price,
      author: b.author,
      tags: b.tags,
      status: b.status,
      createdAt: b.createdAt,
    };
    if (req.user?.role === 'admin') {
      out.content = b.content;
      out.pdfUrl = b.pdfUrl;
    }
    return out;
  });
  res.json({ success: true, data: mapped });
};

exports.getById = async (req, res) => {
  const blog = await Blog.findById(req.params.id).lean();
  if (!blog) {
    return res.status(404).json({ success: false, message: 'Blog not found' });
  }
  const isAdmin = req.user?.role === 'admin';
  const canAccessContent = isAdmin || blog.price === 0;
  let contentAllowed = canAccessContent;
  if (!contentAllowed && req.user) {
    const purchase = await Purchase.findOne({
      userId: req.user._id,
      blogId: blog._id,
      paymentStatus: 'completed',
    });
    contentAllowed = !!purchase;
  }
  const d = {
    id: blog._id.toString(),
    title: blog.title,
    description: blog.description,
    coverImage: blog.coverImage,
    price: blog.price,
    author: blog.author,
    tags: blog.tags,
    status: blog.status,
    createdAt: blog.createdAt,
  };
  if (contentAllowed) {
    d.content = blog.content;
    d.pdfUrl = blog.pdfUrl;
  }
  res.json({ success: true, data: d });
};

exports.create = async (req, res) => {
  let { coverImage } = req.body;
  if (coverImage && coverImage.startsWith('data:')) {
    const url = await uploadImage(coverImage);
    if (url) coverImage = url;
  }
  const payload = { ...req.body, coverImage };
  if (payload.status === undefined) payload.status = 'published';
  const blog = await Blog.create(payload);
  res.status(201).json({
    success: true,
    data: { id: blog._id.toString(), ...blog.toObject() },
  });
};

exports.update = async (req, res) => {
  const updates = { ...req.body };
  if (updates.coverImage && updates.coverImage.startsWith('data:')) {
    const url = await uploadImage(updates.coverImage);
    if (url) updates.coverImage = url;
  }
  const blog = await Blog.findByIdAndUpdate(
    req.params.id,
    updates,
    { new: true, runValidators: true }
  );
  if (!blog) {
    return res.status(404).json({ success: false, message: 'Blog not found' });
  }
  res.json({ success: true, data: { id: blog._id.toString(), ...blog.toObject() } });
};

exports.delete = async (req, res) => {
  const blog = await Blog.findByIdAndDelete(req.params.id);
  if (!blog) {
    return res.status(404).json({ success: false, message: 'Blog not found' });
  }
  res.json({ success: true, message: 'Blog deleted' });
};

exports.checkPurchase = async (req, res) => {
  const purchase = await Purchase.findOne({
    userId: req.user._id,
    blogId: req.params.id,
    paymentStatus: 'completed',
  });
  res.json({ success: true, purchased: !!purchase });
};

/** Create Razorpay order for blog purchase. */
exports.createOrder = async (req, res) => {
  const blogId = req.params.id;
  const blog = await Blog.findById(blogId).lean();
  if (!blog) {
    return res.status(404).json({ success: false, message: 'Blog not found' });
  }
  if (blog.price <= 0) {
    return res.status(400).json({ success: false, message: 'Blog is free; no order needed' });
  }
  const existing = await Purchase.findOne({
    userId: req.user._id,
    blogId,
    paymentStatus: 'completed',
  });
  if (existing) {
    return res.status(400).json({ success: false, message: 'Already purchased' });
  }
  if (!razorpay) {
    return res.status(503).json({ success: false, message: 'Payments not configured' });
  }
  const amountPaise = Math.round(Number(blog.price) * 100);
  if (amountPaise < 1) {
    return res.status(400).json({ success: false, message: 'Invalid amount' });
  }
  try {
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `blog_${blogId}`,
    });
    res.json({
      success: true,
      orderId: order.id,
      amount: amountPaise,
      currency: order.currency || 'INR',
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error('Razorpay order create error:', err);
    res.status(500).json({ success: false, message: err.message || 'Failed to create order' });
  }
};

/** Verify Razorpay payment and create purchase. */
exports.verifyPayment = async (req, res) => {
  const blogId = req.params.id;
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ success: false, message: 'Missing payment details' });
  }
  const blog = await Blog.findById(blogId).lean();
  if (!blog) {
    return res.status(404).json({ success: false, message: 'Blog not found' });
  }
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    return res.status(503).json({ success: false, message: 'Payments not configured' });
  }
  const body = `${razorpay_order_id}|${razorpay_payment_id}`;
  const expectedSignature = crypto.createHmac('sha256', secret).update(body).digest('hex');
  if (expectedSignature !== razorpay_signature) {
    return res.status(400).json({ success: false, message: 'Invalid payment signature' });
  }
  const existing = await Purchase.findOne({
    userId: req.user._id,
    blogId,
    paymentStatus: 'completed',
  });
  if (existing) {
    return res.status(400).json({ success: false, message: 'Already purchased' });
  }
  try {
    await Purchase.create({
      userId: req.user._id,
      blogId,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      amount: blog.price,
      paymentStatus: 'completed',
      purchaseDate: new Date(),
    });
    res.json({ success: true, message: 'Purchase complete' });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: 'Already purchased' });
    }
    console.error('Purchase create error:', err);
    res.status(500).json({ success: false, message: err.message || 'Failed to record purchase' });
  }
};

exports.purchase = async (req, res) => {
  const { blogId } = req.body;
  if (!blogId) {
    return res.status(400).json({ success: false, message: 'blogId required' });
  }
  const blog = await Blog.findById(blogId);
  if (!blog) {
    return res.status(404).json({ success: false, message: 'Blog not found' });
  }
  const existing = await Purchase.findOne({
    userId: req.user._id,
    blogId,
    paymentStatus: 'completed',
  });
  if (existing) {
    return res.status(400).json({ success: false, message: 'Already purchased' });
  }
  const payment = await require('../models/Payment').create({
    userId: req.user._id,
    amount: blog.price,
    currency: 'INR',
    status: 'completed',
    type: 'blog_purchase',
    referenceId: blogId,
    referenceType: 'Blog',
  });
  const purchase = await Purchase.create({
    userId: req.user._id,
    blogId,
    razorpayOrderId: null,
    razorpayPaymentId: null,
    amount: blog.price,
    paymentStatus: 'completed',
    paymentId: payment._id,
  });
  res.status(201).json({
    success: true,
    data: {
      purchaseId: purchase._id.toString(),
      pdfUrl: blog.pdfUrl,
      message: 'Purchase complete',
    },
  });
};
