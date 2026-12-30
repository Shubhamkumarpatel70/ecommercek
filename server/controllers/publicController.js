import mongoose from 'mongoose';
import { BANNER_PLACEMENTS, PRODUCT_STATUS } from '../config/constants.js';
import {
  AffiliateLink,
  Banner,
  Brand,
  Category,
  Product,
  ProductView,
  User,
  WebsiteSettings,
} from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const attachPrimaryLinks = async (products) => {
  if (!products.length) return [];
  const ids = products.map((p) => p._id);
  const links = await AffiliateLink.find({ productId: { $in: ids }, isActive: true })
    .sort({ isPrimary: -1, createdAt: 1 })
    .lean();

  const groupedLinks = new Map();
  links.forEach((link) => {
    const key = link.productId.toString();
    if (!groupedLinks.has(key)) groupedLinks.set(key, []);
    groupedLinks.get(key).push(link);
  });

  return products.map((p) => {
    const prodLinks = groupedLinks.get(p._id.toString()) || [];
    const pricedLinks = prodLinks
      .filter((l) => typeof l.priceOnMarketplace === 'number' && l.priceOnMarketplace >= 0)
      .sort((a, b) => a.priceOnMarketplace - b.priceOnMarketplace);

    const bestPricedLink = pricedLinks[0] || null;
    const primaryAffiliateLink = bestPricedLink || prodLinks[0] || null;
    const effectivePrice =
      bestPricedLink !== null
        ? bestPricedLink.priceOnMarketplace
        : typeof p.currentPrice === 'number'
          ? p.currentPrice
          : null;

    const regularPrice = typeof p.regularPrice === 'number' ? p.regularPrice : null;
    const dynamicDiscount =
      regularPrice && effectivePrice !== null && regularPrice > effectivePrice
        ? Math.round(((regularPrice - effectivePrice) / regularPrice) * 100)
        : 0;

    return {
      ...p,
      currentPrice: effectivePrice,
      discountPercentage: dynamicDiscount,
      primaryAffiliateLink,
      bestMarketplace: bestPricedLink?.marketplaceName || primaryAffiliateLink?.marketplaceName || null,
      storeCount: prodLinks.length,
      priceRange:
        pricedLinks.length > 1
          ? {
              min: pricedLinks[0].priceOnMarketplace,
              max: pricedLinks[pricedLinks.length - 1].priceOnMarketplace,
            }
          : null,
    };
  });
};

const activeBannerQuery = (placement) => {
  const now = new Date();
  return {
    placement,
    isActive: true,
    $and: [
      { $or: [{ startDate: null }, { startDate: { $lte: now } }] },
      { $or: [{ endDate: null }, { endDate: { $gte: now } }] },
    ],
  };
};

export const getHomeData = asyncHandler(async (_req, res) => {
  const [
    settingsDoc,
    heroBanners,
    promoBanners,
    featuredCategories,
    featuredRaw,
    trendingRaw,
    latestRaw,
    bestDealsRaw,
    marketplaces,
  ] = await Promise.all([
    WebsiteSettings.findOne({ singletonKey: 'DEFAULT' }).lean(),
    Banner.find(activeBannerQuery(BANNER_PLACEMENTS.HERO)).sort({ sortOrder: 1, createdAt: -1 }).lean(),
    Banner.find(activeBannerQuery(BANNER_PLACEMENTS.HOME_MID)).sort({ sortOrder: 1, createdAt: -1 }).lean(),
    Category.find({ isActive: true, isFeatured: true, parentCategory: null })
      .sort({ sortOrder: 1, name: 1 })
      .limit(8)
      .lean(),
    Product.find({ status: PRODUCT_STATUS.PUBLISHED, isFeatured: true })
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(8)
      .populate('category', 'name slug')
      .populate('brand', 'name slug')
      .lean(),
    Product.find({ status: PRODUCT_STATUS.PUBLISHED })
      .sort({ clickCount: -1, viewCount: -1, publishedAt: -1 })
      .limit(8)
      .populate('category', 'name slug')
      .populate('brand', 'name slug')
      .lean(),
    Product.find({ status: PRODUCT_STATUS.PUBLISHED })
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(8)
      .populate('category', 'name slug')
      .populate('brand', 'name slug')
      .lean(),
    // Only show real discounts where regularPrice > currentPrice (discountPercentage > 0)
    Product.find({
      status: PRODUCT_STATUS.PUBLISHED,
      discountPercentage: { $gt: 0 },
      regularPrice: { $gt: 0 },
    })
      .sort({ discountPercentage: -1, publishedAt: -1 })
      .limit(8)
      .populate('category', 'name slug')
      .populate('brand', 'name slug')
      .lean(),
    AffiliateLink.distinct('marketplaceName', { isActive: true }),
  ]);

  const [featuredProducts, trendingProducts, latestProducts, bestDeals] = await Promise.all([
    attachPrimaryLinks(featuredRaw),
    attachPrimaryLinks(trendingRaw),
    attachPrimaryLinks(latestRaw),
    attachPrimaryLinks(bestDealsRaw),
  ]);

  return sendSuccess(res, {
    message: 'Homepage data fetched',
    data: {
      settings: settingsDoc || null,
      heroBanners,
      promoBanners,
      featuredCategories,
      featuredProducts,
      trendingProducts,
      latestProducts,
      bestDeals,
      marketplaces: marketplaces.sort(),
    },
  });
});

export const listPublicProducts = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
  const skip = (page - 1) * limit;

  const filter = { status: PRODUCT_STATUS.PUBLISHED };

  // Category filter (accepts slug or ObjectId; includes subcategories when matching parent)
  const categoryParam = String(req.query.category || '').trim();
  if (categoryParam && categoryParam !== 'ALL') {
    let catDoc = null;
    if (mongoose.Types.ObjectId.isValid(categoryParam)) {
      catDoc = await Category.findById(categoryParam).lean();
    } else {
      catDoc = await Category.findOne({ slug: categoryParam.toLowerCase(), isActive: true }).lean();
    }
    if (!catDoc) {
      return sendSuccess(res, {
        message: 'Products fetched',
        data: { products: [], marketplaces: [] },
        meta: { page, limit, total: 0, totalPages: 1 },
      });
    }
    const children = await Category.find({ parentCategory: catDoc._id, isActive: true })
      .select('_id')
      .lean();
    const catIds = [catDoc._id, ...children.map((c) => c._id)];
    filter.$or = [{ category: { $in: catIds } }, { subcategory: { $in: catIds } }];
  }

  // Brand filter (accepts slug or ObjectId)
  const brandParam = String(req.query.brand || '').trim();
  if (brandParam && brandParam !== 'ALL') {
    let brandDoc = null;
    if (mongoose.Types.ObjectId.isValid(brandParam)) {
      brandDoc = await Brand.findById(brandParam).lean();
    } else {
      brandDoc = await Brand.findOne({ slug: brandParam.toLowerCase(), isActive: true }).lean();
    }
    if (!brandDoc) {
      return sendSuccess(res, {
        message: 'Products fetched',
        data: { products: [], marketplaces: [] },
        meta: { page, limit, total: 0, totalPages: 1 },
      });
    }
    filter.brand = brandDoc._id;
  }

  // Price range filter
  const minPrice = req.query.minPrice !== undefined && req.query.minPrice !== '' ? Number(req.query.minPrice) : null;
  const maxPrice = req.query.maxPrice !== undefined && req.query.maxPrice !== '' ? Number(req.query.maxPrice) : null;
  if ((minPrice !== null && Number.isFinite(minPrice)) || (maxPrice !== null && Number.isFinite(maxPrice))) {
    filter.currentPrice = {};
    if (minPrice !== null && Number.isFinite(minPrice)) filter.currentPrice.$gte = minPrice;
    if (maxPrice !== null && Number.isFinite(maxPrice)) filter.currentPrice.$lte = maxPrice;
  }

  // Discount filter
  const minDiscount = req.query.minDiscount ? Number(req.query.minDiscount) : null;
  if (minDiscount && Number.isFinite(minDiscount) && minDiscount > 0) {
    filter.discountPercentage = { $gte: minDiscount };
  }
  if (req.query.deals === 'true') {
    filter.discountPercentage = { $gt: 0 };
  }

  // Availability / featured filters
  if (req.query.available === 'true') filter.isAvailable = true;
  if (req.query.featured === 'true') filter.isFeatured = true;

  // Marketplace filter
  const marketplace = String(req.query.marketplace || '').trim();
  if (marketplace && marketplace !== 'ALL') {
    const productIds = await AffiliateLink.distinct('productId', {
      marketplaceName: new RegExp(`^${escapeRegex(marketplace)}$`, 'i'),
      isActive: true,
    });
    filter._id = { $in: productIds };
  }

  // Search across title, shortDescription, description, tags, brand name, category name
  const search = String(req.query.search || req.query.q || '').trim();
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    const [matchedBrands, matchedCategories] = await Promise.all([
      Brand.find({ name: rx }).select('_id').lean(),
      Category.find({ name: rx }).select('_id').lean(),
    ]);

    const searchOr = [
      { title: rx },
      { shortDescription: rx },
      { description: rx },
      { tags: rx },
    ];
    if (matchedBrands.length > 0) {
      searchOr.push({ brand: { $in: matchedBrands.map((b) => b._id) } });
    }
    if (matchedCategories.length > 0) {
      const ids = matchedCategories.map((c) => c._id);
      searchOr.push({ category: { $in: ids } }, { subcategory: { $in: ids } });
    }

    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
      delete filter.$or;
    } else {
      filter.$or = searchOr;
    }
  }

  // Sorting
  const sortMap = {
    latest: { publishedAt: -1, createdAt: -1 },
    price_asc: { currentPrice: 1, publishedAt: -1 },
    price_desc: { currentPrice: -1, publishedAt: -1 },
    discount_desc: { discountPercentage: -1, publishedAt: -1 },
    most_viewed: { viewCount: -1, publishedAt: -1 },
    most_clicked: { clickCount: -1, publishedAt: -1 },
  };
  const sortObj = sortMap[req.query.sort] || sortMap.latest;

  const [productsRaw, total, marketplaces] = await Promise.all([
    Product.find(filter)
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .populate('category', 'name slug')
      .populate('subcategory', 'name slug')
      .populate('brand', 'name slug')
      .lean(),
    Product.countDocuments(filter),
    AffiliateLink.distinct('marketplaceName', { isActive: true }),
  ]);

  const products = await attachPrimaryLinks(productsRaw);

  return sendSuccess(res, {
    message: 'Products fetched',
    data: { products, marketplaces: marketplaces.sort() },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const getPublicProductBySlug = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    slug: req.params.slug.toLowerCase(),
    status: PRODUCT_STATUS.PUBLISHED,
  })
    .populate('category', 'name slug')
    .populate('subcategory', 'name slug')
    .populate('brand', 'name slug logo description')
    .lean();

  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  const [affiliateLinks, relatedRaw, settingsDoc] = await Promise.all([
    AffiliateLink.find({ productId: product._id, isActive: true })
      .sort({ isPrimary: -1, createdAt: 1 })
      .lean(),
    Product.find({
      status: PRODUCT_STATUS.PUBLISHED,
      category: product.category?._id || product.category,
      _id: { $ne: product._id },
    })
      .sort({ clickCount: -1, viewCount: -1 })
      .limit(4)
      .populate('category', 'name slug')
      .populate('brand', 'name slug')
      .lean(),
    WebsiteSettings.findOne({ singletonKey: 'DEFAULT' })
      .select('affiliateDisclosure siteName')
      .lean(),
  ]);

  const relatedProducts = await attachPrimaryLinks(relatedRaw);

  // Dynamically compute best/lowest price across active affiliate links
  const pricedLinks = affiliateLinks
    .filter((l) => typeof l.priceOnMarketplace === 'number' && l.priceOnMarketplace >= 0)
    .sort((a, b) => a.priceOnMarketplace - b.priceOnMarketplace);
  const bestPricedLink = pricedLinks[0] || null;
  const effectivePrice =
    bestPricedLink !== null
      ? bestPricedLink.priceOnMarketplace
      : typeof product.currentPrice === 'number'
        ? product.currentPrice
        : null;
  const regularPrice = typeof product.regularPrice === 'number' ? product.regularPrice : null;
  const dynamicDiscount =
    regularPrice && effectivePrice !== null && regularPrice > effectivePrice
      ? Math.round(((regularPrice - effectivePrice) / regularPrice) * 100)
      : 0;

  // Track view asynchronously (non-blocking)
  const sessionId = String(req.headers['x-session-id'] || req.cookies?.aff_sid || '').slice(0, 120);
  if (sessionId && !req.cookies?.aff_sid) {
    res.cookie('aff_sid', sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000,
    });
  }
  Product.updateOne({ _id: product._id }, { $inc: { viewCount: 1 } }).catch(() => {});
  ProductView.create({
    productId: product._id,
    userId: req.user?._id || null,
    anonymousSessionId: sessionId,
    viewedAt: new Date(),
  }).catch(() => {});

  // Update logged-in user's recently viewed history (max 15)
  if (req.user?._id) {
    User.findById(req.user._id)
      .then(async (u) => {
        if (!u) return;
        u.recentlyViewed = [
          { product: product._id, viewedAt: new Date() },
          ...(u.recentlyViewed || []).filter(
            (entry) => entry.product.toString() !== product._id.toString()
          ),
        ].slice(0, 15);
        await u.save();
      })
      .catch(() => {});
  }

  return sendSuccess(res, {
    message: 'Product details fetched',
    data: {
      product: {
        ...product,
        currentPrice: effectivePrice,
        discountPercentage: dynamicDiscount,
        bestMarketplace: bestPricedLink?.marketplaceName || null,
        lowestLinkId: bestPricedLink?._id || null,
        viewCount: (product.viewCount || 0) + 1,
      },
      affiliateLinks,
      relatedProducts,
      affiliateDisclosure:
        settingsDoc?.affiliateDisclosure ||
        'Disclosure: We may earn a commission when you purchase through links on our site at no extra cost to you.',
    },
  });
});

export const searchSuggestions = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) {
    return sendSuccess(res, { data: { products: [], categories: [], brands: [] } });
  }
  const rx = new RegExp(escapeRegex(q), 'i');

  const [products, categories, brands] = await Promise.all([
    Product.find({
      status: PRODUCT_STATUS.PUBLISHED,
      $or: [{ title: rx }, { tags: rx }],
    })
      .sort({ clickCount: -1, viewCount: -1 })
      .limit(6)
      .select('title slug images currentPrice currency')
      .lean(),
    Category.find({ isActive: true, name: rx }).limit(4).select('name slug').lean(),
    Brand.find({ isActive: true, name: rx }).limit(4).select('name slug').lean(),
  ]);

  return sendSuccess(res, {
    data: { products, categories, brands },
  });
});

export const getProductsByIds = asyncHandler(async (req, res) => {
  const raw = String(req.query.ids || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => mongoose.Types.ObjectId.isValid(s))
    .slice(0, 50);

  if (!raw.length) {
    return sendSuccess(res, { message: 'Products fetched', data: { products: [] } });
  }

  const productsRaw = await Product.find({
    _id: { $in: raw },
    status: PRODUCT_STATUS.PUBLISHED,
  })
    .populate('category', 'name slug')
    .populate('brand', 'name slug')
    .lean();

  const products = await attachPrimaryLinks(productsRaw);
  return sendSuccess(res, { message: 'Products fetched', data: { products } });
});

export const getPublicSettings = asyncHandler(async (_req, res) => {
  const settings = await WebsiteSettings.findOne({ singletonKey: 'DEFAULT' }).lean();
  return sendSuccess(res, {
    message: 'Public settings fetched',
    data: { settings: settings || null },
  });
});

export const listPublicBanners = asyncHandler(async (req, res) => {
  const placement = req.query.placement ? String(req.query.placement).toUpperCase() : null;
  const query = placement ? activeBannerQuery(placement) : { isActive: true };
  const banners = await Banner.find(query).sort({ sortOrder: 1, createdAt: -1 }).lean();
  return sendSuccess(res, {
    message: 'Banners fetched',
    data: { banners },
  });
});
