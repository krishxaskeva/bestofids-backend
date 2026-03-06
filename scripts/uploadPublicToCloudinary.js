/**
 * Upload all files from frontend/website/public to Cloudinary, then delete local copies.
 * Preserves path structure under folder bestofids/public.
 *
 * Prerequisites: .env with CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET.
 * Run from backend: node scripts/uploadPublicToCloudinary.js
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const fs = require('fs');
const path = require('path');
const { uploadFile } = require('../services/cloudinary');

const EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.avif', '.ico', '.jfif']);
const SKIP_NAMES = new Set(['.DS_Store', 'cloudinary-assets.json']);

const BACKEND_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.resolve(BACKEND_DIR, '../frontend/website/public');
const CLOUDINARY_FOLDER = 'bestofids/public';

function getAllFiles(dir, base = '') {
  const results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    const rel = base ? `${base}/${e.name}` : e.name;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      results.push(...getAllFiles(full, rel));
    } else if (!SKIP_NAMES.has(e.name)) {
      const ext = path.extname(e.name).toLowerCase();
      if (EXTENSIONS.has(ext)) {
        results.push({ full, rel });
      }
    }
  }
  return results;
}

function getPublicId(relPath) {
  const ext = path.extname(relPath);
  return relPath.slice(0, -ext.length).replace(/\\/g, '/');
}

function getBaseUrl() {
  const raw = process.env.CLOUDINARY_CLOUD_NAME;
  const name = raw ? String(raw).trim().replace(/\s+/g, '_') : null;
  if (!name) return null;
  return `https://res.cloudinary.com/${name}/image/upload/${CLOUDINARY_FOLDER}`;
}

async function main() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim().replace(/\s+/g, '_');
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    console.error('Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET in backend/.env');
    process.exit(1);
  }

  console.log('Using Cloudinary cloud_name:', cloudName);
  console.log('API Key length:', apiKey.length, '(expected: numeric, e.g. 15 digits)\n');

  if (!fs.existsSync(PUBLIC_DIR)) {
    console.error('Public folder not found:', PUBLIC_DIR);
    process.exit(1);
  }

  const files = getAllFiles(PUBLIC_DIR);
  console.log(`Found ${files.length} image/icon files to upload.`);

  const baseUrl = getBaseUrl();
  const uploaded = [];
  const failed = [];

  for (const { full, rel } of files) {
    const publicId = getPublicId(rel);
    process.stdout.write(`Uploading ${rel}... `);
    const result = await uploadFile(full, publicId, CLOUDINARY_FOLDER);
    if (result && result.secure_url) {
      console.log('OK');
      uploaded.push({ rel, url: result.secure_url });
    } else {
      console.log('FAILED');
      failed.push(rel);
    }
  }

  if (failed.length) {
    console.error('\nFailed uploads:', failed.length);
    failed.forEach((f) => console.error('  -', f));
    console.error('\nIf you see "Invalid cloud_name" above:');
    console.error('  1. Open https://console.cloudinary.com and sign in.');
    console.error('  2. Copy the exact "Cloud name" from Dashboard or Settings → API Keys.');
    console.error('  3. Set CLOUDINARY_CLOUD_NAME in backend/.env to that value (no spaces).');
    console.error('  4. Re-run this script. No local files were deleted when uploads fail.');
  }

  const faviconRel = 'images/best-of-ids-logo-watermark.png';
  const faviconEntry = uploaded.find((u) => u.rel === faviconRel || u.rel.replace(/\\/g, '/') === faviconRel);
  const faviconUrl = faviconEntry ? faviconEntry.url : (baseUrl ? `${baseUrl}/${faviconRel}` : '');

  // Write assets config for frontend (optional; baseUrl is the main one to use in .env)
  const assetsPath = path.join(PUBLIC_DIR, 'cloudinary-assets.json');
  const assets = {
    baseUrl: baseUrl || '',
    faviconUrl,
    uploadedCount: uploaded.length,
    failedCount: failed.length,
  };
  fs.writeFileSync(assetsPath, JSON.stringify(assets, null, 2), 'utf8');
  console.log('\nWrote', assetsPath);

  // Update index.html to use Cloudinary favicon when we have baseUrl
  const indexPath = path.join(PUBLIC_DIR, 'index.html');
  let indexHtml = fs.readFileSync(indexPath, 'utf8');
  if (faviconUrl && baseUrl) {
    indexHtml = indexHtml.replace(
      /href="%PUBLIC_URL%\/images\/best-of-ids-logo-watermark\.png"/g,
      `href="${faviconUrl}"`
    );
    fs.writeFileSync(indexPath, indexHtml, 'utf8');
    console.log('Updated index.html favicon to Cloudinary URL.');
  }

  // Update manifest.json icon srcs to full Cloudinary URLs
  const manifestPath = path.join(PUBLIC_DIR, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest.icons && baseUrl) {
    const iconBase = `${baseUrl}/images/best-of-ids-logo-watermark.png`;
    manifest.icons = manifest.icons.map((icon) => ({ ...icon, src: iconBase }));
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
    console.log('Updated manifest.json icons to Cloudinary URL.');
  }

  // Delete uploaded files
  console.log('\nDeleting local files...');
  for (const { full } of uploaded) {
    try {
      fs.unlinkSync(full);
    } catch (err) {
      console.error('Could not delete', full, err.message);
    }
  }

  // Remove empty directories under public/images
  function removeEmptyDirs(dir) {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        removeEmptyDirs(full);
        if (fs.readdirSync(full).length === 0) fs.rmdirSync(full);
      }
    }
  }
  removeEmptyDirs(path.join(PUBLIC_DIR, 'images'));

  console.log('\nDone. Add to frontend .env:');
  console.log(`REACT_APP_ASSETS_BASE=${baseUrl}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
