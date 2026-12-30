import { PERMISSIONS, PRODUCT_STATUS, ROLES } from '../config/constants.js';
import {
  AffiliateLink,
  Brand,
  Category,
  Product,
  Wishlist,
} from '../models/index.js';
import { logAdminActivity } from '../services/activityLogService.js';
import { importFromProductUrl } from '../services/productImportService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateSlug } from '../utils/slug.js';

const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ensureUniqueSlug = async (baseText, excludeId = null) => {
  const base = generateSlug(baseText) || 'product';
  let candidate = base;
  let suffix = 1;
  while (suffix < 1000) {
    const query = excludeId ? { slug: candidate, _id: { $ne: excludeId } } : { slug: candidate };
    const exists = await Product.exists(query);
    if (!exists) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
  return `${base}-${Date.now()}`;
};

const canManageAllProducts = (user) =>
  user.role === ROLES.SUPER_ADMIN ||
  user.hasPermission(PERMISSIONS.PRODUCTS_PUBLISH) ||
  user.hasPermission(PERMISSIONS.PRODUCTS_EDIT);

const assertCanAccessProduct = (user, product) => {
  if (user.role === ROLES.SUPER_ADMIN) return;
  if (product.createdBy?.toString() === user._id.toString()) return;
  if (user.hasPermission(PERMISSIONS.PRODUCTS_EDIT) || user.hasPermission(PERMISSIONS.PRODUCTS_PUBLISH)) {
    return;
  }
  throw ApiError.forbidden('You are not authorized to access this product', 'PERMISSION_DENIED');
};

export const listManagedProducts = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const search = String(req.query.search || '').trim();
  const status = String(req.query.status || 'ALL').toUpperCase();
  const category = String(req.query.category || '').trim();
  const brand = String(req.query.brand || '').trim();
  const featured = req.query.featured;

  const filter = {};
  if (!canManageAllProducts(req.user)) {
    filter.createdBy = req.user._id;
  }
  if (status && status !== 'ALL' && Object.values(PRODUCT_STATUS).includes(status)) {
    filter.status = status;
  }
  if (category && category !== 'ALL') {
    filter.$or = [{ category }, { subcategory: category }];
  }
  if (brand && brand !== 'ALL') {
    filter.brand = brand;
  }
  if (featured === 'true') filter.isFeatured = true;
  if (featured === 'false') filter.isFeatured = false;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    const searchCond = [{ title: rx }, { slug: rx }, { tags: rx }];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchCond }];
      delete filter.$or;
    } else {
      filter.$or = searchCond;
    }
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('category', 'name slug')
      .populate('subcategory', 'name slug')
      .populate('brand', 'name slug')
      .populate('createdBy', 'name email role')
      .lean(),
    Product.countDocuments(filter),
  ]);

  // Attach affiliate link counts
  const ids = products.map((p) => p._id);
  const linkCounts = await AffiliateLink.aggregate([
    { $match: { productId: { $in: ids } } },
    { $group: { _id: '$productId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(linkCounts.map((l) => [l._id.toString(), l.count]));

  const enriched = products.map((p) => ({
    ...p,
    affiliateLinkCount: countMap.get(p._id.toString()) || 0,
  }));

  return sendSuccess(res, {
    message: 'Products fetched',
    data: { products: enriched },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const getManagedProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate('category', 'name slug')
    .populate('subcategory', 'name slug')
    .populate('brand', 'name slug')
    .populate('createdBy', 'name email role')
    .populate('approvedBy', 'name email');

  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  assertCanAccessProduct(req.user, product);
  const affiliateLinks = await AffiliateLink.find({ productId: product._id }).sort({
    isPrimary: -1,
    createdAt: 1,
  });

  return sendSuccess(res, {
    message: 'Product fetched',
    data: { product, affiliateLinks },
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  const data = req.body;

  const categoryExists = await Category.exists({ _id: data.category });
  if (!categoryExists) {
    throw ApiError.badRequest('Selected category does not exist');
  }
  if (data.subcategory) {
    const subExists = await Category.exists({ _id: data.subcategory });
    if (!subExists) throw ApiError.badRequest('Selected subcategory does not exist');
  }
  if (data.brand) {
    const brandExists = await Brand.exists({ _id: data.brand });
    if (!brandExists) throw ApiError.badRequest('Selected brand does not exist');
  }

  const canPublish =
    req.user.role === ROLES.SUPER_ADMIN || req.user.hasPermission(PERMISSIONS.PRODUCTS_PUBLISH);

  let finalStatus = data.status || PRODUCT_STATUS.DRAFT;
  if (finalStatus === PRODUCT_STATUS.PUBLISHED && !canPublish) {
    throw ApiError.forbidden(
      'You do not have permission to publish directly. Save as draft or submit for approval.',
      'PERMISSION_DENIED'
    );
  }

  const slug = await ensureUniqueSlug(data.slug || data.title);
  const isFeatured = req.user.role === ROLES.SUPER_ADMIN ? Boolean(data.isFeatured) : false;

  const product = await Product.create({
    title: data.title,
    slug,
    shortDescription: data.shortDescription,
    description: data.description,
    images: data.images,
    category: data.category,
    subcategory: data.subcategory || null,
    brand: data.brand || null,
    tags: data.tags,
    currency: data.currency || 'INR',
    regularPrice: data.regularPrice ?? null,
    currentPrice: data.currentPrice ?? null,
    specifications: data.specifications,
    highlights: data.highlights,
    status: finalStatus,
    isFeatured,
    isAvailable: data.isAvailable ?? true,
    seo: data.seo,
    createdBy: req.user._id,
    approvedBy: finalStatus === PRODUCT_STATUS.PUBLISHED ? req.user._id : null,
    approvedAt: finalStatus === PRODUCT_STATUS.PUBLISHED ? new Date() : null,
    publishedAt: finalStatus === PRODUCT_STATUS.PUBLISHED ? new Date() : null,
  });

  await logAdminActivity({
    req,
    action: 'PRODUCT_CREATED',
    entityType: 'PRODUCT',
    entityId: product._id,
    description: `Created product "${product.title}" with status ${product.status}`,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Product created successfully',
    data: { product },
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  assertCanAccessProduct(req.user, product);
  const data = req.body;

  const canPublish =
    req.user.role === ROLES.SUPER_ADMIN || req.user.hasPermission(PERMISSIONS.PRODUCTS_PUBLISH);

  if (data.status === PRODUCT_STATUS.PUBLISHED && product.status !== PRODUCT_STATUS.PUBLISHED && !canPublish) {
    throw ApiError.forbidden(
      'You do not have permission to publish products directly.',
      'PERMISSION_DENIED'
    );
  }

  if (data.category) {
    const exists = await Category.exists({ _id: data.category });
    if (!exists) throw ApiError.badRequest('Selected category does not exist');
    product.category = data.category;
  }
  if (data.subcategory !== undefined) {
    if (data.subcategory) {
      const exists = await Category.exists({ _id: data.subcategory });
      if (!exists) throw ApiError.badRequest('Selected subcategory does not exist');
    }
    product.subcategory = data.subcategory || null;
  }
  if (data.brand !== undefined) {
    if (data.brand) {
      const exists = await Brand.exists({ _id: data.brand });
      if (!exists) throw ApiError.badRequest('Selected brand does not exist');
    }
    product.brand = data.brand || null;
  }

  const scalarFields = [
    'title',
    'shortDescription',
    'description',
    'images',
    'tags',
    'currency',
    'regularPrice',
    'currentPrice',
    'specifications',
    'highlights',
    'isAvailable',
    'seo',
  ];
  scalarFields.forEach((field) => {
    if (data[field] !== undefined) {
      product[field] = data[field];
    }
  });

  if (data.slug !== undefined && data.slug !== product.slug) {
    product.slug = await ensureUniqueSlug(data.slug || product.title, product._id);
  }

  if (data.isFeatured !== undefined && req.user.role === ROLES.SUPER_ADMIN) {
    product.isFeatured = data.isFeatured;
  }

  if (data.status !== undefined) {
    product.status = data.status;
    if (data.status === PRODUCT_STATUS.PUBLISHED && !product.publishedAt) {
      product.publishedAt = new Date();
      product.approvedBy = req.user._id;
      product.approvedAt = new Date();
      product.rejectionReason = '';
    }
  }

  await product.save();

  await logAdminActivity({
    req,
    action: 'PRODUCT_UPDATED',
    entityType: 'PRODUCT',
    entityId: product._id,
    description: `Updated product "${product.title}"`,
    metadata: { status: product.status },
  });

  return sendSuccess(res, {
    message: 'Product updated successfully',
    data: { product },
  });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  if (
    req.user.role !== ROLES.SUPER_ADMIN &&
    product.createdBy.toString() !== req.user._id.toString() &&
    !req.user.hasPermission(PERMISSIONS.PRODUCTS_DELETE)
  ) {
    throw ApiError.forbidden('You are not authorized to delete this product');
  }

  const title = product.title;
  await Promise.all([
    AffiliateLink.deleteMany({ productId: product._id }),
    Wishlist.updateMany({ productIds: product._id }, { $pull: { productIds: product._id } }),
    product.deleteOne(),
  ]);

  await logAdminActivity({
    req,
    action: 'PRODUCT_DELETED',
    entityType: 'PRODUCT',
    entityId: req.params.id,
    description: `Deleted product "${title}"`,
  });

  return sendSuccess(res, {
    message: 'Product deleted successfully',
  });
});

export const submitForApproval = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found');

  assertCanAccessProduct(req.user, product);
  if (product.status === PRODUCT_STATUS.PUBLISHED) {
    throw ApiError.badRequest('Product is already published');
  }

  product.status = PRODUCT_STATUS.PENDING_APPROVAL;
  product.rejectionReason = '';
  await product.save();

  await logAdminActivity({
    req,
    action: 'PRODUCT_SUBMITTED',
    entityType: 'PRODUCT',
    entityId: product._id,
    description: `Submitted product "${product.title}" for approval`,
  });

  return sendSuccess(res, {
    message: 'Product submitted for Super Admin approval',
    data: { product },
  });
});

export const approveProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found');

  product.status = PRODUCT_STATUS.PUBLISHED;
  product.approvedBy = req.user._id;
  product.approvedAt = new Date();
  product.publishedAt = product.publishedAt || new Date();
  product.rejectionReason = '';
  await product.save();

  await logAdminActivity({
    req,
    action: 'PRODUCT_APPROVED',
    entityType: 'PRODUCT',
    entityId: product._id,
    description: `Approved and published product "${product.title}"`,
  });

  return sendSuccess(res, {
    message: 'Product approved and published',
    data: { product },
  });
});

export const rejectProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found');

  product.status = PRODUCT_STATUS.REJECTED;
  product.rejectionReason = req.body.reason;
  await product.save();

  await logAdminActivity({
    req,
    action: 'PRODUCT_REJECTED',
    entityType: 'PRODUCT',
    entityId: product._id,
    description: `Rejected product "${product.title}": ${req.body.reason}`,
  });

  return sendSuccess(res, {
    message: 'Product submission rejected',
    data: { product },
  });
});

export const togglePublish = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found');

  const { publish } = req.body;
  product.status = publish ? PRODUCT_STATUS.PUBLISHED : PRODUCT_STATUS.DRAFT;
  if (publish) {
    product.publishedAt = product.publishedAt || new Date();
    product.approvedBy = req.user._id;
    product.approvedAt = new Date();
    product.rejectionReason = '';
  }
  await product.save();

  await logAdminActivity({
    req,
    action: publish ? 'PRODUCT_PUBLISHED' : 'PRODUCT_UNPUBLISHED',
    entityType: 'PRODUCT',
    entityId: product._id,
    description: `${publish ? 'Published' : 'Unpublished'} product "${product.title}"`,
  });

  return sendSuccess(res, {
    message: publish ? 'Product published' : 'Product moved to draft',
    data: { product },
  });
});

export const toggleFeatured = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found');

  product.isFeatured = req.body.isFeatured;
  await product.save();

  await logAdminActivity({
    req,
    action: product.isFeatured ? 'PRODUCT_FEATURED' : 'PRODUCT_UNFEATURED',
    entityType: 'PRODUCT',
    entityId: product._id,
    description: `${product.isFeatured ? 'Featured' : 'Unfeatured'} product "${product.title}"`,
  });

  return sendSuccess(res, {
    message: product.isFeatured ? 'Product marked as featured' : 'Product removed from featured',
    data: { product },
  });
});

export const importProductUrl = asyncHandler(async (req, res) => {
  const result = await importFromProductUrl(req.body.url);
  return sendSuccess(res, {
    message: result.message,
    data: result,
  });
});
