import { Category, Product } from '../models/index.js';
import { ROLES } from '../config/constants.js';
import { logAdminActivity } from '../services/activityLogService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateSlug } from '../utils/slug.js';

const ensureUniqueSlug = async (baseText, excludeId = null) => {
  const base = generateSlug(baseText) || 'category';
  let candidate = base;
  let suffix = 1;
  while (suffix < 1000) {
    const query = excludeId ? { slug: candidate, _id: { $ne: excludeId } } : { slug: candidate };
    const exists = await Category.exists(query);
    if (!exists) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
  return `${base}-${Date.now()}`;
};

export const listCategories = asyncHandler(async (req, res) => {
  const isPrivileged =
    req.user && (req.user.role === ROLES.ADMIN || req.user.role === ROLES.SUPER_ADMIN);
  const includeInactive = isPrivileged && req.query.includeInactive === 'true';
  const featuredOnly = req.query.featured === 'true';
  const parentOnly = req.query.parentOnly === 'true';
  const tree = req.query.tree === 'true';

  const filter = {};
  if (!includeInactive) filter.isActive = true;
  if (featuredOnly) filter.isFeatured = true;
  if (parentOnly) filter.parentCategory = null;

  const categories = await Category.find(filter)
    .sort({ sortOrder: 1, name: 1 })
    .populate('parentCategory', 'name slug')
    .lean();

  if (tree) {
    const byParent = new Map();
    categories.forEach((cat) => {
      const parentId = cat.parentCategory?._id?.toString() || 'ROOT';
      if (!byParent.has(parentId)) byParent.set(parentId, []);
      byParent.get(parentId).push({ ...cat, children: [] });
    });
    const roots = (byParent.get('ROOT') || []).map((root) => ({
      ...root,
      children: byParent.get(root._id.toString()) || [],
    }));
    return sendSuccess(res, {
      message: 'Category tree fetched',
      data: { categories: roots },
    });
  }

  return sendSuccess(res, {
    message: 'Categories fetched',
    data: { categories },
  });
});

export const getCategoryBySlug = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug, isActive: true }).populate(
    'parentCategory',
    'name slug'
  );
  if (!category) {
    throw ApiError.notFound('Category not found');
  }
  const subcategories = await Category.find({
    parentCategory: category._id,
    isActive: true,
  }).sort({ sortOrder: 1, name: 1 });

  return sendSuccess(res, {
    message: 'Category fetched',
    data: { category, subcategories },
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, slug, description, imageUrl, parentCategory, isActive, isFeatured, sortOrder } =
    req.body;

  if (parentCategory) {
    const parent = await Category.findById(parentCategory);
    if (!parent) {
      throw ApiError.badRequest('Selected parent category does not exist');
    }
  }

  const finalSlug = await ensureUniqueSlug(slug || name);
  const category = await Category.create({
    name,
    slug: finalSlug,
    description,
    image: { url: imageUrl || '', publicId: '' },
    parentCategory: parentCategory || null,
    isActive,
    isFeatured,
    sortOrder,
  });

  await logAdminActivity({
    req,
    action: 'CATEGORY_CREATED',
    entityType: 'CATEGORY',
    entityId: category._id,
    description: `Created category "${category.name}"`,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Category created successfully',
    data: { category },
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw ApiError.notFound('Category not found');
  }

  const { name, slug, description, imageUrl, parentCategory, isActive, isFeatured, sortOrder } =
    req.body;

  if (parentCategory !== undefined) {
    if (parentCategory && parentCategory === category._id.toString()) {
      throw ApiError.badRequest('A category cannot be its own parent');
    }
    if (parentCategory) {
      const parent = await Category.findById(parentCategory);
      if (!parent) throw ApiError.badRequest('Selected parent category does not exist');
    }
    category.parentCategory = parentCategory || null;
  }

  if (name !== undefined) category.name = name;
  if (slug !== undefined || (name !== undefined && !category.slug)) {
    category.slug = await ensureUniqueSlug(slug || name || category.name, category._id);
  }
  if (description !== undefined) category.description = description;
  if (imageUrl !== undefined) {
    category.image = { url: imageUrl, publicId: imageUrl ? category.image?.publicId || '' : '' };
  }
  if (isActive !== undefined) category.isActive = isActive;
  if (isFeatured !== undefined) category.isFeatured = isFeatured;
  if (sortOrder !== undefined) category.sortOrder = sortOrder;

  await category.save();

  await logAdminActivity({
    req,
    action: 'CATEGORY_UPDATED',
    entityType: 'CATEGORY',
    entityId: category._id,
    description: `Updated category "${category.name}"`,
  });

  return sendSuccess(res, {
    message: 'Category updated successfully',
    data: { category },
  });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw ApiError.notFound('Category not found');
  }

  const [childCount, productCount] = await Promise.all([
    Category.countDocuments({ parentCategory: category._id }),
    Product.countDocuments({ $or: [{ category: category._id }, { subcategory: category._id }] }),
  ]);

  if (childCount > 0) {
    throw ApiError.conflict(
      'Cannot delete a category that has subcategories. Remove or reassign them first.'
    );
  }
  if (productCount > 0) {
    throw ApiError.conflict(
      `Cannot delete category linked to ${productCount} product(s). Reassign them first.`
    );
  }

  const name = category.name;
  await category.deleteOne();

  await logAdminActivity({
    req,
    action: 'CATEGORY_DELETED',
    entityType: 'CATEGORY',
    entityId: req.params.id,
    description: `Deleted category "${name}"`,
  });

  return sendSuccess(res, {
    message: 'Category deleted successfully',
  });
});
