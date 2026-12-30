import { PERMISSIONS, PRODUCT_STATUS, ROLES } from '../config/constants.js';
import { AffiliateLink, Product } from '../models/index.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAdminOverview = asyncHandler(async (req, res) => {
  const canViewAll =
    req.user.role === ROLES.SUPER_ADMIN ||
    req.user.hasPermission(PERMISSIONS.PRODUCTS_EDIT) ||
    req.user.hasPermission(PERMISSIONS.PRODUCTS_PUBLISH) ||
    req.user.hasPermission(PERMISSIONS.ANALYTICS_VIEW);

  const scopeFilter = canViewAll ? {} : { createdBy: req.user._id };

  const [
    totalProducts,
    publishedProducts,
    draftProducts,
    pendingProducts,
    rejectedProducts,
    totalsAgg,
    mostClickedProducts,
    recentlyAddedProducts,
  ] = await Promise.all([
    Product.countDocuments(scopeFilter),
    Product.countDocuments({ ...scopeFilter, status: PRODUCT_STATUS.PUBLISHED }),
    Product.countDocuments({ ...scopeFilter, status: PRODUCT_STATUS.DRAFT }),
    Product.countDocuments({ ...scopeFilter, status: PRODUCT_STATUS.PENDING_APPROVAL }),
    Product.countDocuments({ ...scopeFilter, status: PRODUCT_STATUS.REJECTED }),
    Product.aggregate([
      { $match: scopeFilter },
      {
        $group: {
          _id: null,
          totalViews: { $sum: '$viewCount' },
          totalClicks: { $sum: '$clickCount' },
        },
      },
    ]),
    Product.find(scopeFilter)
      .sort({ clickCount: -1, createdAt: -1 })
      .limit(5)
      .select('title slug status viewCount clickCount currentPrice'),
    Product.find(scopeFilter)
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('category', 'name')
      .select('title slug status viewCount clickCount createdAt category'),
  ]);

  const affiliateLinkCount = canViewAll
    ? await AffiliateLink.countDocuments()
    : await AffiliateLink.countDocuments({ createdBy: req.user._id });

  const totals = totalsAgg[0] || { totalViews: 0, totalClicks: 0 };

  return sendSuccess(res, {
    message: 'Admin overview fetched',
    data: {
      scope: canViewAll ? 'ALL' : 'OWN',
      stats: {
        totalProducts,
        publishedProducts,
        draftProducts,
        pendingProducts,
        rejectedProducts,
        affiliateLinkCount,
        totalViews: totals.totalViews,
        totalClicks: totals.totalClicks,
      },
      mostClickedProducts,
      recentlyAddedProducts,
    },
  });
});
