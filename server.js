require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');

if (!process.env.JWT_SECRET) {
  console.warn('[JWT] Not set — auth tokens may be invalid. Set JWT_SECRET in .env.');
} else {
  console.log('[JWT] Configured');
}

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const patientCareRoutes = require('./routes/patientCareRoutes');
const blogRoutes = require('./routes/blogRoutes');
const educationRoutes = require('./routes/educationRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const statsRoutes = require('./routes/statsRoutes');
const contactRoutes = require('./routes/contactRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const { verifyEmailConnection } = require('./services/emailService');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many attempts. Try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many requests. Try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

async function start() {
  await connectDB();

  console.log('--- Integrations ---');
  console.log('MongoDB:    connected');
  console.log('Cloudinary:', process.env.CLOUDINARY_CLOUD_NAME ? 'configured' : 'not configured');
  console.log('SMTP:      ', process.env.SMTP_USER || process.env.SMTP_EMAIL ? (process.env.SMTP_PASS || process.env.SMTP_PASSWORD ? 'configured' : 'missing password') : 'not configured');
  console.log('Razorpay:  ', process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET ? 'configured' : 'not configured');
  console.log('JWT:       ', process.env.JWT_SECRET ? 'configured' : 'not set');
  console.log('-------------------');

  await verifyEmailConnection();

  const app = express();
  const PORT = process.env.PORT || 5005;

  // Behind reverse proxies (Nginx/PM2/Cloud), trust X-Forwarded-* so
  // express-rate-limit can identify client IPs correctly.
  const trustProxyRaw = String(process.env.TRUST_PROXY || '').trim().toLowerCase();
  const trustProxy =
    trustProxyRaw === 'true' || trustProxyRaw === '1'
      ? true
      : trustProxyRaw === 'false' || trustProxyRaw === '0'
        ? false
        : process.env.NODE_ENV === 'production';
  app.set('trust proxy', trustProxy);
  console.log('[Express] trust proxy =', trustProxy);

  // Allow frontend origin(s) - support dev (3000/4173) and preview (4173)
  const allowedOrigins = [
    process.env.FRONTEND_URL,
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:4173',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:3001',
    'http://127.0.0.1:4173',
  ].filter(Boolean);

  app.use(cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) cb(null, true);
      else cb(null, false);
    },
    credentials: true,
  }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // API request logging — do not log body for auth routes (passwords)
  app.use((req, res, next) => {
    const skipBody = /^\/api\/auth\/(login|signup|admin\/login|forgot-password|verify-reset-otp)/i.test(req.url);
    const timestamp = new Date().toISOString();
    const body = !skipBody && req.body && Object.keys(req.body).length ? req.body : undefined;
    console.log(`[API] ${timestamp} ${req.method} ${req.url}`, body !== undefined ? body : '');
    next();
  });

  // Rate limiting for auth and contact
  app.use('/api/auth', authLimiter);
  app.use('/api/contact', contactLimiter);

  // API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/patient-care', patientCareRoutes);
  app.use('/api/blogs', blogRoutes);
  app.use('/api/education', educationRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/stats', statsRoutes);
  app.use('/api/contact', contactRoutes);
  app.use('/api/notifications', notificationRoutes);

  app.get('/api/health', (req, res) => {
    res.json({ ok: true, message: 'Best of IDs API' });
  });

  app.use((err, req, res, next) => {
    console.error('Error in request handler:', err.message);
    console.error(err.stack);
    res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Server error',
    });
  });

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
