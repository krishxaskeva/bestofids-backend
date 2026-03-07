/**
 * Razorpay payment service. Uses env: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET.
 * Export Razorpay instance only when keys are configured.
 */
let razorpayInstance = null;

if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  const Razorpay = require('razorpay');
  razorpayInstance = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
  console.log('[Razorpay] Connected — payments enabled');
} else {
  console.warn('[Razorpay] Not configured — RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET missing. Blog payments will be disabled.');
}

function getRazorpayWebhookSecret() {
  return process.env.RAZORPAY_WEBHOOK_SECRET || '';
}

module.exports = {
  razorpay: razorpayInstance,
  getRazorpayWebhookSecret,
};
