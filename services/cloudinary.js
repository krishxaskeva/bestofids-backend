const cloudinary = require('cloudinary').v2;

function getCloudinaryConfig() {
  const raw = process.env.CLOUDINARY_CLOUD_NAME;
  const cloudName = raw ? String(raw).trim().replace(/\s+/g, '_') : null;
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  return { cloudName, apiKey, apiSecret };
}

const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
if (!cloudName || !apiKey || !apiSecret) {
  console.warn('Warning: CLOUDINARY_CLOUD_NAME, API_KEY, or API_SECRET is missing. Image uploads will be skipped.');
} else {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
  });
}

async function uploadImage(base64DataOrBuffer, folder = 'bestofids') {
  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    return null;
  }
  try {
    const result = await cloudinary.uploader.upload(base64DataOrBuffer, { folder });
    return result.secure_url;
  } catch (err) {
    console.error('Cloudinary upload error:', err);
    return null;
  }
}

/**
 * Upload a local file to Cloudinary. Used by scripts (e.g. uploadPublicToCloudinary).
 * @param {string} filePath - Absolute path to the file
 * @param {string} publicId - Public ID (path without extension), e.g. 'images/about/banner_img'
 * @param {string} folder - Cloudinary folder prefix, e.g. 'bestofids/public'
 * @returns {Promise<{ secure_url: string } | null>}
 */
async function uploadFile(filePath, publicId, folder = 'bestofids/public') {
  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    return null;
  }
  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder,
      public_id: publicId,
      use_filename: false,
      unique_filename: false,
    });
    return result;
  } catch (err) {
    console.error('Cloudinary upload error:', err);
    return null;
  }
}

module.exports = { uploadImage, uploadFile };
