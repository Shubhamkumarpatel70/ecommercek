import { isCloudinaryConfigured } from '../config/cloudinary.js';
import { User } from '../models/User.js';
import { deleteCloudinaryImage, uploadImageBuffer } from '../services/cloudinaryService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getMediaStatus = asyncHandler(async (_req, res) => {
  return sendSuccess(res, {
    message: 'Media configuration status',
    data: {
      cloudinaryConfigured: isCloudinaryConfigured(),
      maxFileSizeMB: 5,
      allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    },
  });
});

export const uploadSingle = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('Please select an image file to upload');
  }
  const folder = String(req.body.folder || '').replace(/[^a-zA-Z0-9/_-]/g, '');
  const baseFolder = process.env.CLOUDINARY_FOLDER || 'affiliate-platform';
  const uploaded = await uploadImageBuffer(req.file.buffer, {
    folder: folder ? `${baseFolder}/${folder}` : baseFolder,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Image uploaded successfully',
    data: { image: uploaded },
  });
});

export const uploadMultiple = asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    throw ApiError.badRequest('Please select one or more image files to upload');
  }

  const baseFolder = process.env.CLOUDINARY_FOLDER || 'affiliate-platform';
  const uploaded = await Promise.all(
    req.files.map((file) =>
      uploadImageBuffer(file.buffer, { folder: `${baseFolder}/products` })
    )
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: `${uploaded.length} image(s) uploaded successfully`,
    data: { images: uploaded },
  });
});

export const deleteImage = asyncHandler(async (req, res) => {
  const publicId = decodeURIComponent(req.params.publicId || '').trim();
  if (!publicId) {
    throw ApiError.badRequest('publicId is required');
  }
  const result = await deleteCloudinaryImage(publicId);
  return sendSuccess(res, {
    message: result.deleted ? 'Image deleted from Cloudinary' : 'Image deletion skipped',
    data: result,
  });
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('Please select a profile image to upload');
  }

  const baseFolder = process.env.CLOUDINARY_FOLDER || 'affiliate-platform';
  const uploaded = await uploadImageBuffer(req.file.buffer, {
    folder: `${baseFolder}/avatars`,
  });

  const user = await User.findById(req.user._id);
  const oldPublicId = user?.avatar?.publicId;
  user.avatar = { url: uploaded.url, publicId: uploaded.publicId };
  await user.save();

  if (oldPublicId && oldPublicId !== uploaded.publicId) {
    deleteCloudinaryImage(oldPublicId).catch(() => {});
  }

  return sendSuccess(res, {
    message: 'Profile picture updated successfully',
    data: { user: user.toJSON(), avatar: user.avatar },
  });
});
