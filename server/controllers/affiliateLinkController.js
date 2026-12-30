import { PERMISSIONS, ROLES } from '../config/constants.js';
import { AffiliateLink, Product } from '../models/index.js';
import { logAdminActivity } from '../services/activityLogService.js';
import { fetchLivePriceFromUrl } from '../services/livePriceService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const assertCanEditProduct = (user, product) => {
  if (user.role === ROLES.SUPER_ADMIN) return;
  if (product.createdBy?.toString() === user._id.toString()) return;
  if (user.hasPermission(PERMISSIONS.PRODUCTS_EDIT) || user.hasPermission(PERMISSIONS.PRODUCTS_PUBLISH)) {
    return;
  }
  throw ApiError.forbidden('You are not authorized to manage affiliate links for this product');
};

const syncProductBestPrice = async (productId) => {
  try {
    const pricedLinks = await AffiliateLink.find({
      productId,
      isActive: true,
      priceOnMarketplace: { $ne: null, $gte: 0 },
    })
      .sort({ priceOnMarketplace: 1 })
      .select('priceOnMarketplace')
      .lean();

    if (!pricedLinks.length) return;
    const lowestPrice = pricedLinks[0].priceOnMarketplace;
    const product = await Product.findById(productId);
    if (!product) return;

    if (product.currentPrice !== lowestPrice) {
      product.currentPrice = lowestPrice;
      await product.save();
    }
  } catch (err) {
    console.error('[PRICE_SYNC] Failed to sync product best price:', err.message);
  }
};

export const listProductLinks = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.productId);
  if (!product) throw ApiError.notFound('Product not found');
  assertCanEditProduct(req.user, product);

  const links = await AffiliateLink.find({ productId: product._id }).sort({
    isPrimary: -1,
    createdAt: 1,
  });

  return sendSuccess(res, {
    message: 'Affiliate links fetched',
    data: { affiliateLinks: links },
  });
});

export const createAffiliateLink = asyncHandler(async (req, res) => {
  const {
    productId,
    marketplaceName,
    affiliateUrl,
    buttonText,
    priceOnMarketplace,
    isActive,
    isPrimary,
  } = req.body;

  const product = await Product.findById(productId);
  if (!product) throw ApiError.notFound('Product not found');
  assertCanEditProduct(req.user, product);

  const existingCount = await AffiliateLink.countDocuments({ productId: product._id });
  const shouldBePrimary = Boolean(isPrimary) || existingCount === 0;

  if (shouldBePrimary) {
    await AffiliateLink.updateMany({ productId: product._id }, { $set: { isPrimary: false } });
  }

  const link = await AffiliateLink.create({
    productId: product._id,
    marketplaceName,
    affiliateUrl,
    buttonText: buttonText || `Buy on ${marketplaceName}`,
    priceOnMarketplace: priceOnMarketplace ?? null,
    isActive,
    isPrimary: shouldBePrimary,
    createdBy: req.user._id,
  });

  await logAdminActivity({
    req,
    action: 'AFFILIATE_LINK_CREATED',
    entityType: 'PRODUCT',
    entityId: product._id,
    description: `Added ${marketplaceName} affiliate link to "${product.title}"`,
  });

  if (typeof link.priceOnMarketplace === 'number') {
    await syncProductBestPrice(product._id);
  }

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Affiliate link added successfully',
    data: { affiliateLink: link },
  });
});

export const updateAffiliateLink = asyncHandler(async (req, res) => {
  const link = await AffiliateLink.findById(req.params.id);
  if (!link) throw ApiError.notFound('Affiliate link not found');

  const product = await Product.findById(link.productId);
  if (!product) throw ApiError.notFound('Associated product not found');
  assertCanEditProduct(req.user, product);

  const { marketplaceName, affiliateUrl, buttonText, priceOnMarketplace, isActive, isPrimary } =
    req.body;

  if (isPrimary === true) {
    await AffiliateLink.updateMany(
      { productId: link.productId, _id: { $ne: link._id } },
      { $set: { isPrimary: false } }
    );
    link.isPrimary = true;
  } else if (isPrimary === false) {
    link.isPrimary = false;
  }

  if (marketplaceName !== undefined) link.marketplaceName = marketplaceName;
  if (affiliateUrl !== undefined) link.affiliateUrl = affiliateUrl;
  if (buttonText !== undefined) link.buttonText = buttonText;
  if (priceOnMarketplace !== undefined) link.priceOnMarketplace = priceOnMarketplace;
  if (isActive !== undefined) link.isActive = isActive;

  await link.save();
  await syncProductBestPrice(link.productId);

  await logAdminActivity({
    req,
    action: 'AFFILIATE_LINK_UPDATED',
    entityType: 'PRODUCT',
    entityId: product._id,
    description: `Updated ${link.marketplaceName} affiliate link on "${product.title}"`,
  });

  return sendSuccess(res, {
    message: 'Affiliate link updated successfully',
    data: { affiliateLink: link },
  });
});

export const deleteAffiliateLink = asyncHandler(async (req, res) => {
  const link = await AffiliateLink.findById(req.params.id);
  if (!link) throw ApiError.notFound('Affiliate link not found');

  const product = await Product.findById(link.productId);
  if (product) assertCanEditProduct(req.user, product);

  const wasPrimary = link.isPrimary;
  const { productId, marketplaceName } = link;
  await link.deleteOne();

  // Promote another active link if we deleted the primary one
  if (wasPrimary) {
    const fallback = await AffiliateLink.findOne({ productId, isActive: true }).sort({
      createdAt: 1,
    });
    if (fallback) {
      fallback.isPrimary = true;
      await fallback.save();
    }
  }

  if (product) {
    await syncProductBestPrice(productId);
    await logAdminActivity({
      req,
      action: 'AFFILIATE_LINK_DELETED',
      entityType: 'PRODUCT',
      entityId: product._id,
      description: `Deleted ${marketplaceName} affiliate link from "${product.title}"`,
    });
  }

  return sendSuccess(res, {
    message: 'Affiliate link deleted successfully',
  });
});

export const refreshLinkPrice = asyncHandler(async (req, res) => {
  const link = await AffiliateLink.findById(req.params.id);
  if (!link) throw ApiError.notFound('Affiliate link not found');

  const product = await Product.findById(link.productId);
  if (!product) throw ApiError.notFound('Associated product not found');
  assertCanEditProduct(req.user, product);

  const result = await fetchLivePriceFromUrl(link.affiliateUrl);
  const previousPrice = link.priceOnMarketplace;
  let priceChanged = false;

  link.lastPriceCheckedAt = new Date();
  link.lastPriceSyncStatus = result.status;
  link.lastPriceSyncMessage = String(result.message || '').slice(0, 300);

  if (result.status === 'OK' && typeof result.price === 'number') {
    priceChanged = result.price !== previousPrice;
    link.priceOnMarketplace = result.price;
  }

  await link.save();

  if (result.status === 'OK') {
    await syncProductBestPrice(product._id);
  }

  return sendSuccess(res, {
    message: result.message,
    data: {
      affiliateLink: link,
      sync: {
        status: result.status,
        source: result.source || null,
        previousPrice,
        newPrice: result.price,
        priceChanged,
      },
    },
  });
});

export const runBatchPriceSync = async ({ limit = 50 } = {}) => {
  const links = await AffiliateLink.find({ isActive: true })
    .sort({ lastPriceCheckedAt: 1, updatedAt: 1 })
    .limit(limit);

  const summary = {
    checked: 0,
    updated: 0,
    unchanged: 0,
    blocked: 0,
    noPriceFound: 0,
    noApiKey: 0,
    errors: 0,
  };

  for (const link of links) {
    const result = await fetchLivePriceFromUrl(link.affiliateUrl);
    summary.checked += 1;

    link.lastPriceCheckedAt = new Date();
    link.lastPriceSyncStatus = result.status;
    link.lastPriceSyncMessage = String(result.message || '').slice(0, 300);

    if (result.status === 'OK' && typeof result.price === 'number') {
      if (link.priceOnMarketplace !== result.price) {
        link.priceOnMarketplace = result.price;
        summary.updated += 1;
        await link.save();
        await syncProductBestPrice(link.productId);
      } else {
        summary.unchanged += 1;
        await link.save();
      }
    } else {
      await link.save();
      if (result.status === 'BLOCKED') summary.blocked += 1;
      else if (result.status === 'NO_API_KEY') summary.noApiKey += 1;
      else if (result.status === 'NO_PRICE_FOUND') summary.noPriceFound += 1;
      else summary.errors += 1;
    }
  }

  return summary;
};

export const syncAllPrices = asyncHandler(async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.body?.limit, 10) || 40));
  const summary = await runBatchPriceSync({ limit });

  await logAdminActivity({
    req,
    action: 'PRICES_SYNCED',
    entityType: 'PRODUCT',
    entityId: 'BATCH',
    description: `Checked ${summary.checked} affiliate links (${summary.updated} updated, ${summary.blocked} blocked, ${summary.noApiKey} need API key)`,
    metadata: summary,
  });

  return sendSuccess(res, {
    message: `Checked ${summary.checked} link(s): ${summary.updated} updated, ${summary.unchanged} unchanged, ${summary.blocked + summary.noApiKey} blocked/need API key.`,
    data: { summary },
  });
});
