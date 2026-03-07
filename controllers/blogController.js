const Blog = require('../models/Blog');
const Purchase = require('../models/Purchase');
const crypto = require('crypto');
const { uploadImage } = require('../services/cloudinary');
const { razorpay } = require('../services/paymentService');
const { createNotification } = require('../services/notificationHelper');

exports.list = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    const isAdmin = req.user?.role === 'admin';
    if (!isAdmin || status !== 'all') {
      filter.status = 'published';
    }
    console.log('Fetching blogs from database, filter:', filter);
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
    console.log('Blogs list fetched, count:', mapped.length);
    res.json({ success: true, data: mapped });
  } catch (error) {
    console.error('Error in list (blogController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.getById = async (req, res) => {
  try {
    const blogId = req.params.id;
    console.log('Fetching blog with id:', blogId);
    const blog = await Blog.findById(blogId).lean();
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
  } catch (error) {
    console.error('Error in getById (blogController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.create = async (req, res) => {
  try {
    let { coverImage } = req.body;
    if (coverImage && coverImage.startsWith('data:')) {
      console.log('Uploading blog cover image to Cloudinary');
      const url = await uploadImage(coverImage);
      if (url) {
        coverImage = url;
        console.log('Upload success, coverImage URL set');
      }
    }
    const payload = { ...req.body, coverImage };
    if (payload.status === undefined) payload.status = 'published';
    console.log('Saving blog to database');
    const blog = await Blog.create(payload);
    console.log('Blog created with id:', blog._id);
    if (blog.status === 'published') {
      createNotification('New blog published', 'blog_published');
    }
    res.status(201).json({
      success: true,
      data: { id: blog._id.toString(), ...blog.toObject() },
    });
  } catch (error) {
    console.error('Error in create (blogController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.update = async (req, res) => {
  try {
    const updates = { ...req.body };
    if (updates.coverImage && updates.coverImage.startsWith('data:')) {
      console.log('Uploading updated cover image to Cloudinary');
      const url = await uploadImage(updates.coverImage);
      if (url) updates.coverImage = url;
    }
    console.log('Updating blog in database, id:', req.params.id);
    const blog = await Blog.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }
    if (updates.status === 'published') {
      createNotification('Blog published', 'blog_published');
    }
    res.json({ success: true, data: { id: blog._id.toString(), ...blog.toObject() } });
  } catch (error) {
    console.error('Error in update (blogController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.delete = async (req, res) => {
  try {
    const blogId = req.params.id;
    console.log('Deleting blog with id:', blogId);
    const blog = await Blog.findByIdAndDelete(blogId);
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }
    res.json({ success: true, message: 'Blog deleted' });
  } catch (error) {
    console.error('Error in delete (blogController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

exports.checkPurchase = async (req, res) => {
  try {
    const purchase = await Purchase.findOne({
      userId: req.user._id,
      blogId: req.params.id,
      paymentStatus: 'completed',
    });
    res.json({ success: true, purchased: !!purchase });
  } catch (error) {
    console.error('Error in checkPurchase (blogController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/** Create Razorpay order for blog purchase. */
exports.createOrder = async (req, res) => {
  try {
    const blogId = req.params.id;
    console.log('Creating Razorpay order for blog:', blogId);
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
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `blog_${blogId}`,
    });
    console.log('Razorpay order created, orderId:', order.id);
    res.json({
      success: true,
      orderId: order.id,
      amount: amountPaise,
      currency: order.currency || 'INR',
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error('Error in createOrder (blogController):', error.message);
    console.error('Razorpay order create error:', error);
    console.error(error.stack);
    res.status(500).json({ success: false, message: error.message || 'Failed to create order' });
  }
};

/** Verify Razorpay payment and create purchase. */
exports.verifyPayment = async (req, res) => {
  try {
    const blogId = req.params.id;
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    console.log('Verifying Razorpay payment for blog:', blogId, 'orderId:', razorpay_order_id);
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
      console.error('Payment verification failed: invalid signature');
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
    await Purchase.create({
      userId: req.user._id,
      blogId,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      amount: blog.price,
      paymentStatus: 'completed',
      purchaseDate: new Date(),
    });
    console.log('Payment verification success, purchase recorded for blog:', blogId);
    createNotification('Payment received for blog purchase', 'blog_purchase');
    res.json({ success: true, message: 'Purchase complete' });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Already purchased' });
    }
    console.error('Error in verifyPayment (blogController):', error.message);
    console.error('Purchase create error:', error);
    console.error(error.stack);
    res.status(500).json({ success: false, message: error.message || 'Failed to record purchase' });
  }
};

exports.purchase = async (req, res) => {
  try {
    const { blogId } = req.body;
    if (!blogId) {
      return res.status(400).json({ success: false, message: 'blogId required' });
    }
    console.log('Processing free purchase for blog:', blogId);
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
    console.log('Purchase complete (free), purchaseId:', purchase._id);
    createNotification('Payment received for blog purchase', 'blog_purchase');
    res.status(201).json({
      success: true,
      data: {
        purchaseId: purchase._id.toString(),
        pdfUrl: blog.pdfUrl,
        message: 'Purchase complete',
      },
    });
  } catch (error) {
    console.error('Error in purchase (blogController):', error.message);
    console.error(error.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
