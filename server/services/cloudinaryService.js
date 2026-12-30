import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { ApiError } from '../utils/ApiError.js';

export const uploadImageBuffer = (buffer, { folder = null, resourceType = 'image' } = {}) => {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Cloudinary is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env, or use Image URL entry.',
      null,
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }

  const targetFolder = folder || process.env.CLOUDINARY_FOLDER || 'affiliate-platform';

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: targetFolder,
        resource_type: resourceType,
        transformation: [{ quality: 'auto:good', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) {
          return reject(ApiError.internal(`Image upload failed: ${error.message}`));
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
        });
      }
    );
    uploadStream.end(buffer);
  });
};

export const deleteCloudinaryImage = async (publicId) => {
  if (!publicId || !isCloudinaryConfigured()) {
    return { deleted: false };
  }
  const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  return { deleted: result?.result === 'ok', raw: result?.result };
};
