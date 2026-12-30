import { Brand, Product } from '../models/index.js';
import { ROLES } from '../config/constants.js';
import { logAdminActivity } from '../services/activityLogService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateSlug } from '../utils/slug.js';

const ensureUniqueSlug = async (baseText, excludeId = null) => {
  const base = generateSlug(baseText) || 'brand';
  let candidate = base;
  let suffix = 1;
  while (suffix < 1000) {
    const query = excludeId ? { slug: candidate, _id: { $ne: excludeId } } : { slug: candidate };
    const exists = await Brand.exists(query);
    if (!exists) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
  return `${base}-${Date.now()}`;
};

export const listBrands = asyncHandler(async (req, res) => {
  const isPrivileged =
    req.user && (req.user.role === ROLES.ADMIN || req.user.role === ROLES.SUPER_ADMIN);
  const includeInactive = isPrivileged && req.query.includeInactive === 'true';

  const filter = includeInactive ? {} : { isActive: true };
  const brands = await Brand.find(filter).sort({ name: 1 }).lean();

  return sendSuccess(res, {
    message: 'Brands fetched',
    data: { brands },
  });
});

export const getBrandBySlug = asyncHandler(async (req, res) => {
  const brand = await Brand.findOne({ slug: req.params.slug, isActive: true });
  if (!brand) {
    throw ApiError.notFound('Brand not found');
  }
  return sendSuccess(res, {
    message: 'Brand fetched',
    data: { brand },
  });
});

export const createBrand = asyncHandler(async (req, res) => {
  const { name, slug, description, logoUrl, websiteUrl, isActive } = req.body;
  const finalSlug = await ensureUniqueSlug(slug || name);

  const brand = await Brand.create({
    name,
    slug: finalSlug,
    description,
    logo: { url: logoUrl || '', publicId: '' },
    websiteUrl: websiteUrl || '',
    isActive,
  });

  await logAdminActivity({
    req,
    action: 'BRAND_CREATED',
    entityType: 'BRAND',
    entityId: brand._id,
    description: `Created brand "${brand.name}"`,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Brand created successfully',
    data: { brand },
  });
});

export const updateBrand = asyncHandler(async (req, res) => {
  const brand = await Brand.findById(req.params.id);
  if (!brand) {
    throw ApiError.notFound('Brand not found');
  }

  const { name, slug, description, logoUrl, websiteUrl, isActive } = req.body;
  if (name !== undefined) brand.name = name;
  if (slug !== undefined || (name !== undefined && !brand.slug)) {
    brand.slug = await ensureUniqueSlug(slug || name || brand.name, brand._id);
  }
  if (description !== undefined) brand.description = description;
  if (logoUrl !== undefined) {
    brand.logo = { url: logoUrl, publicId: logoUrl ? brand.logo?.publicId || '' : '' };
  }
  if (websiteUrl !== undefined) brand.websiteUrl = websiteUrl;
  if (isActive !== undefined) brand.isActive = isActive;

  await brand.save();

  await logAdminActivity({
    req,
    action: 'BRAND_UPDATED',
    entityType: 'BRAND',
    entityId: brand._id,
    description: `Updated brand "${brand.name}"`,
  });

  return sendSuccess(res, {
    message: 'Brand updated successfully',
    data: { brand },
  });
});

export const deleteBrand = asyncHandler(async (req, res) => {
  const brand = await Brand.findById(req.params.id);
  if (!brand) {
    throw ApiError.notFound('Brand not found');
  }

  const productCount = await Product.countDocuments({ brand: brand._id });
  if (productCount > 0) {
    throw ApiError.conflict(
      `Cannot delete brand linked to ${productCount} product(s). Reassign them first.`
    );
  }

  const name = brand.name;
  await brand.deleteOne();

  await logAdminActivity({
    req,
    action: 'BRAND_DELETED',
    entityType: 'BRAND',
    entityId: req.params.id,
    description: `Deleted brand "${name}"`,
  });

  return sendSuccess(res, {
    message: 'Brand deleted successfully',
  });
});
