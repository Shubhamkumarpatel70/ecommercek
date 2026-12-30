import { Banner } from '../models/index.js';
import { logAdminActivity } from '../services/activityLogService.js';
import { deleteCloudinaryImage } from '../services/cloudinaryService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listManagedBanners = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.placement && req.query.placement !== 'ALL') {
    filter.placement = String(req.query.placement).toUpperCase();
  }
  if (req.query.status === 'ACTIVE') filter.isActive = true;
  if (req.query.status === 'INACTIVE') filter.isActive = false;

  const banners = await Banner.find(filter).sort({ placement: 1, sortOrder: 1, createdAt: -1 }).lean();

  return sendSuccess(res, {
    message: 'Banners fetched',
    data: { banners },
  });
});

export const createBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.create(req.body);

  await logAdminActivity({
    req,
    action: 'BANNER_CREATED',
    entityType: 'BANNER',
    entityId: banner._id,
    description: `Created banner "${banner.title}" (${banner.placement})`,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Banner created successfully',
    data: { banner },
  });
});

export const updateBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findById(req.params.id);
  if (!banner) throw ApiError.notFound('Banner not found');

  const oldPublicId = banner.image?.publicId || '';
  const newPublicId = req.body.image?.publicId;

  const allowedFields = [
    'title',
    'subtitle',
    'image',
    'ctaText',
    'ctaUrl',
    'placement',
    'sortOrder',
    'isActive',
    'startDate',
    'endDate',
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      banner[field] = req.body[field];
    }
  });

  if (banner.startDate && banner.endDate && banner.endDate < banner.startDate) {
    throw ApiError.badRequest('End date must be on or after start date');
  }

  await banner.save();

  if (oldPublicId && newPublicId !== undefined && newPublicId !== oldPublicId) {
    deleteCloudinaryImage(oldPublicId).catch(() => {});
  }

  await logAdminActivity({
    req,
    action: 'BANNER_UPDATED',
    entityType: 'BANNER',
    entityId: banner._id,
    description: `Updated banner "${banner.title}"`,
  });

  return sendSuccess(res, {
    message: 'Banner updated successfully',
    data: { banner },
  });
});

export const deleteBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findById(req.params.id);
  if (!banner) throw ApiError.notFound('Banner not found');

  const { title, image } = banner;
  await banner.deleteOne();

  if (image?.publicId) {
    deleteCloudinaryImage(image.publicId).catch(() => {});
  }

  await logAdminActivity({
    req,
    action: 'BANNER_DELETED',
    entityType: 'BANNER',
    entityId: req.params.id,
    description: `Deleted banner "${title}"`,
  });

  return sendSuccess(res, {
    message: 'Banner deleted successfully',
  });
});
