const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
    if (!uri) {
      console.error('[MongoDB] Connection error: MONGO_URI (or MONGODB_URI) is not set');
      process.exit(1);
    }
    console.log('[MongoDB] Connecting...');
    const conn = await mongoose.connect(uri);
    console.log('[MongoDB] Connected — host:', conn.connection.host);
  } catch (err) {
    console.error('[MongoDB] Connection error:', err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
