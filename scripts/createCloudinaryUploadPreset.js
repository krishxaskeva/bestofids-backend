/**
 * One-time script: creates the unsigned Cloudinary upload preset used by the frontend.
 * Run from backend: node scripts/createCloudinaryUploadPreset.js
 * Requires .env with CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET.
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const cloudinary = require('cloudinary').v2;

const PRESET_NAME = 'bestofids_unsigned';

function main() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    console.error('Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET in .env');
    process.exit(1);
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  });

  cloudinary.api
    .create_upload_preset({
      name: PRESET_NAME,
      unsigned: true,
      folder: 'bestofids',
    })
    .then((result) => {
      console.log('Upload preset created:', result.name || PRESET_NAME);
      console.log('Set in frontend .env: REACT_APP_CLOUDINARY_UPLOAD_PRESET=' + (result.name || PRESET_NAME));
    })
    .catch((err) => {
      if (err.error && err.error.message && err.error.message.includes('already exists')) {
        console.log('Preset "' + PRESET_NAME + '" already exists. Frontend uploads should work.');
        return;
      }
      console.error('Failed to create upload preset:', err.error || err.message || err);
      process.exit(1);
    });
}

main();
