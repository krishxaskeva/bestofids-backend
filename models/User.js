const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    roleType: {
      type: String,
      enum: ['student', 'doctor', 'patient', 'health_professional'],
      required: function () {
        return this.role === 'user';
      },
    },
    phone: { type: String, trim: true },
    avatar: { type: String },
    resetPasswordOTP: { type: String },
    resetPasswordExpire: { type: Date },
    resetPasswordAttempts: { type: Number, default: 0 },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
