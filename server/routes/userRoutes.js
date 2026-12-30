import { Router } from 'express';
import { PRODUCT_STATUS } from '../config/constants.js';
import { AffiliateLink, Product, User } from '../models/index.js';
import { authenticate } from '../middleware/auth.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate);

router.get(
  '/recently-viewed',
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select('recentlyViewed').lean();
    const entries = user?.recentlyViewed || [];
    const ids = entries.map((e) => e.product);

    if (!ids.length) {
      return sendSuccess(res, { message: 'Recently viewed fetched', data: { products: [] } });
    }

    const [rawProducts, links] = await Promise.all([
      Product.find({ _id: { $in: ids }, status: PRODUCT_STATUS.PUBLISHED })
        .populate('category', 'name slug')
        .populate('brand', 'name slug')
        .lean(),
      AffiliateLink.find({ productId: { $in: ids }, isActive: true })
        .sort({ isPrimary: -1, createdAt: 1 })
        .lean(),
    ]);

    const productMap = new Map(rawProducts.map((p) => [p._id.toString(), p]));
    const linkMap = new Map();
    links.forEach((l) => {
      const k = l.productId.toString();
      if (!linkMap.has(k)) linkMap.set(k, l);
    });

    const ordered = entries
      .map((entry) => {
        const p = productMap.get(entry.product.toString());
        if (!p) return null;
        return {
          ...p,
          viewedAt: entry.viewedAt,
          primaryAffiliateLink: linkMap.get(p._id.toString()) || null,
        };
      })
      .filter(Boolean);

    return sendSuccess(res, {
      message: 'Recently viewed products fetched',
      data: { products: ordered },
    });
  })
);

router.delete(
  '/recently-viewed',
  asyncHandler(async (req, res) => {
    await User.updateOne({ _id: req.user._id }, { $set: { recentlyViewed: [] } });
    return sendSuccess(res, { message: 'Recently viewed history cleared' });
  })
);

export default router;
