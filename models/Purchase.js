const mongoose = require('mongoose');

const purchaseSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    blogId: { type: mongoose.Schema.Types.ObjectId, ref: 'Blog', required: true },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    amount: { type: Number },
    paymentStatus: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
    purchaseDate: { type: Date, default: Date.now },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  },
  { timestamps: true }
);

// One purchase per user per blog
purchaseSchema.index({ userId: 1, blogId: 1 }, { unique: true });

module.exports = mongoose.model('Purchase', purchaseSchema);
