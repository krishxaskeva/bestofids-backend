/**
 * Create or reset admin user to match ADMIN_EMAIL and ADMIN_PASSWORD from .env.
 * Run: node scripts/seedAdmin.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const MONGODB_URI = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/bestofids';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@bestofids.com').trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@123';

async function seed() {
  await mongoose.connect(MONGODB_URI);
  const existing = await User.findOne({ email: ADMIN_EMAIL }).select('+password');
  if (existing) {
    existing.password = ADMIN_PASSWORD;
    existing.role = 'admin';
    existing.name = existing.name || 'Admin';
    await existing.save();
    console.log('Admin credentials updated for:', ADMIN_EMAIL);
  } else {
    await User.create({
      name: 'Admin',
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: 'admin',
    });
    console.log('Admin user created:', ADMIN_EMAIL);
  }
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
