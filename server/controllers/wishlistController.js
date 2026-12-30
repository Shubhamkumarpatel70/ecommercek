import mongoose from 'mongoose';
import { PRODUCT_STATUS } from '../config/constants.js';
import { AffiliateLink, Product, Wishlist } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const attachPrimaryLinks = async (products) => {
  if (!products.length) return [];
  const ids = products.map((p) => p._id);
  const links = await AffiliateLink.find({ productId: { $in: ids }, isActive: true })
    .sort({ isPrimary: -1, createdAt: 1 })
    .lean();

  const map = new Map();
  links.forEach((l) => {
    const key = l.productId.toString();
    if (!map.has(key)) map.set(key, l);
  });

  return products.map((p) => ({
    ...p,
    primaryAffiliateLink: map.get(p._id.toString()) || null,
  }));
};

const getOrCreateWishlist = async (userId) => {
  let doc = await Wishlist.findOne({ userId });
  if (!doc) {
    doc = await Wishlist.create({ userId, productIds: [] });
  }
  return doc;
};

const loadWishlistProducts = async (productIds) => {
  if (!productIds.length) return [];
  const raw = await Product.find({
    _id: { $in: productIds },
    status: PRODUCT_STATUS.PUBLISHED,
  })
    .populate('category', 'name slug')
    .populate('brand', 'name slug')
    .lean();

  return attachPrimaryLinks(raw);
};

export const getWishlist = asyncHandler(async (req, res) => {
  const doc = await getOrCreateWishlist(req.user._id);
  const products = await loadWishlistProducts(doc.productIds);

  return sendSuccess(res, {
    message: 'Wishlist fetched',
    data: {
      productIds: products.map((p) => p._id.toString()),
      products,
    },
  });
});

export const toggleWishlistItem = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw ApiError.badRequest('Invalid productId');
  }

  const productExists = await Product.exists({
    _id: productId,
    status: PRODUCT_STATUS.PUBLISHED,
  });
  if (!productExists) {
    throw ApiError.notFound('Product not found or unavailable');
  }

  const doc = await getOrCreateWishlist(req.user._id);
  const idx = doc.productIds.findIndex((id) => id.toString() === productId);
  let added = false;
  if (idx === -1) {
    doc.productIds.unshift(productId);
    added = true;
  } else {
    doc.productIds.splice(idx, 1);
  }
  await doc.save();

  return sendSuccess(res, {
    message: added ? 'Added to wishlist' : 'Removed from wishlist',
    data: {
      added,
      productIds: doc.productIds.map((id) => id.toString()),
    },
  });
});

export const mergeGuestWishlist = asyncHandler(async (req, res) => {
  const incoming = Array.isArray(req.body.productIds) ? req.body.productIds : [];
  const validIds = incoming
    .filter((id) => typeof id === 'string' && mongoose.Types.ObjectId.isValid(id))
    .slice(0, 100);

  const doc = await getOrCreateWishlist(req.user._id);
  if (validIds.length > 0) {
    const publishedProducts = await Product.find({
      _id: { $in: validIds },
      status: PRODUCT_STATUS.PUBLISHED,
    })
      .select('_id')
      .lean();

    const existingSet = new Set(doc.productIds.map((id) => id.toString()));
    publishedProducts.forEach((p) => {
      const str = p._id.toString();
      if (!existingSet.has(str)) {
        doc.productIds.push(p._id);
        existingSet.add(str);
      }
    });
    await doc.save();
  }

  const products = await loadWishlistProducts(doc.productIds);
  return sendSuccess(res, {
    message: 'Wishlist synced successfully',
    data: {
      productIds: products.map((p) => p._id.toString()),
      products,
    },
  });
});

export const removeWishlistItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw ApiError.badRequest('Invalid productId');
  }

  const doc = await getOrCreateWishlist(req.user._id);
  doc.productIds = doc.productIds.filter((id) => id.toString() !== productId);
  await doc.save();

  return sendSuccess(res, {
    message: 'Removed from wishlist',
    data: { productIds: doc.productIds.map((id) => id.toString()) },
  });
});
