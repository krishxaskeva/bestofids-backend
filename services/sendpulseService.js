const https = require('https');

const SENDPULSE_API_HOST = 'api.sendpulse.com';
const SENDPULSE_TOKEN_PATH = '/oauth/access_token';
const SENDPULSE_SEND_EMAIL_PATH = '/smtp/emails';
const TOKEN_EXPIRY_BUFFER_MS = 30 * 1000;

let cachedAccessToken = null;
let cachedTokenExpiresAt = 0;
let tokenRequestPromise = null;

function getSendpulseConfig() {
  return {
    clientId: String(process.env.SENDPULSE_CLIENT_ID || '').trim(),
    clientSecret: String(process.env.SENDPULSE_CLIENT_SECRET || '').trim(),
    fromEmail: String(process.env.SENDPULSE_FROM_EMAIL || 'info@bestofids.in').trim(),
    fromName: String(process.env.SENDPULSE_FROM_NAME || 'Best of IDs').trim(),
  };
}

function doJsonRequest({ method, path, headers = {}, body }) {
  const payload = body ? JSON.stringify(body) : null;
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: SENDPULSE_API_HOST,
        path,
        method,
        headers: {
          Accept: 'application/json',
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...headers,
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          let parsed = null;
          try {
            parsed = raw ? JSON.parse(raw) : {};
          } catch (parseError) {
            return reject(new Error(`SendPulse non-JSON response (${res.statusCode}): ${raw}`));
          }

          if (res.statusCode < 200 || res.statusCode >= 300) {
            const message = parsed?.error_description || parsed?.message || parsed?.error || `HTTP ${res.statusCode}`;
            const err = new Error(`SendPulse API request failed: ${message}`);
            err.statusCode = res.statusCode;
            err.response = parsed;
            return reject(err);
          }

          return resolve(parsed);
        });
      }
    );

    req.on('error', (error) => reject(error));
    req.setTimeout(15000, () => req.destroy(new Error('SendPulse API request timed out')));
    if (payload) req.write(payload);
    req.end();
  });
}

function isTokenValid() {
  return Boolean(cachedAccessToken && Date.now() + TOKEN_EXPIRY_BUFFER_MS < cachedTokenExpiresAt);
}

async function requestAccessToken() {
  const { clientId, clientSecret } = getSendpulseConfig();
  if (!clientId || !clientSecret) {
    throw new Error('SendPulse is not configured. Missing SENDPULSE_CLIENT_ID or SENDPULSE_CLIENT_SECRET.');
  }

  const response = await doJsonRequest({
    method: 'POST',
    path: SENDPULSE_TOKEN_PATH,
    body: {
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    },
  });

  const token = String(response?.access_token || '').trim();
  const expiresInSec = Number(response?.expires_in || 0);
  if (!token || !expiresInSec) {
    throw new Error('SendPulse token response is missing access_token or expires_in.');
  }

  cachedAccessToken = token;
  cachedTokenExpiresAt = Date.now() + expiresInSec * 1000;
  return cachedAccessToken;
}

async function getAccessToken() {
  if (isTokenValid()) return cachedAccessToken;

  if (!tokenRequestPromise) {
    tokenRequestPromise = requestAccessToken().finally(() => {
      tokenRequestPromise = null;
    });
  }

  return tokenRequestPromise;
}

function buildSendpulsePayload({ to, subject, html, text }) {
  const { fromEmail, fromName } = getSendpulseConfig();
  return {
    email: {
      html: String(html || ''),
      text: String(text || ''),
      subject: String(subject || ''),
      from: {
        name: fromName,
        email: fromEmail,
      },
      to: [{ email: String(to || '').trim() }],
    },
  };
}

async function sendEmail({ to, subject, html, text = '' }) {
  if (!to || !subject || !html) {
    throw new Error('sendEmail requires to, subject and html.');
  }

  const payload = buildSendpulsePayload({ to, subject, html, text });

  try {
    const token = await getAccessToken();
    return await doJsonRequest({
      method: 'POST',
      path: SENDPULSE_SEND_EMAIL_PATH,
      headers: { Authorization: `Bearer ${token}` },
      body: payload,
    });
  } catch (error) {
    console.error('[SendPulse] Email send failed:', {
      to,
      subject,
      message: error?.message,
      statusCode: error?.statusCode,
      response: error?.response,
    });
    throw error;
  }
}

async function verifySendpulseConnection() {
  try {
    await getAccessToken();
    console.log('[SendPulse] API token verified');
  } catch (error) {
    console.error('[SendPulse] API verify failed:', {
      message: error?.message,
      statusCode: error?.statusCode,
      response: error?.response,
    });
  }
}

module.exports = { sendEmail, getAccessToken, verifySendpulseConnection };
