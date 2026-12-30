import mongoose from 'mongoose';
import { DEVICE_CATEGORIES, PRODUCT_STATUS } from '../config/constants.js';
import {
  AffiliateClick,
  AffiliateLink,
  Category,
  Product,
  ProductView,
} from '../models/index.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const calcCtr = (clicks, views) => (views > 0 ? Number(((clicks / views) * 100).toFixed(2)) : 0);

const calcPercentDelta = (current, previous) => {
  if (previous === null || previous === undefined) return null;
  if (previous === 0) return current > 0 ? 100 : 0;
  return Number((((current - previous) / previous) * 100).toFixed(1));
};

const resolveRange = (rangeParam = '30d') => {
  const key = String(rangeParam || '30d').toLowerCase();
  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  if (key === '7d' || key === '30d' || key === '90d') {
    const days = Number.parseInt(key, 10);
    const startDate = new Date(todayStart);
    startDate.setDate(startDate.getDate() - (days - 1));
    const prevStartDate = new Date(startDate);
    prevStartDate.setDate(prevStartDate.getDate() - days);
    return {
      key,
      label: `Last ${days} days`,
      days,
      granularity: 'day',
      startDate,
      prevStartDate,
      prevEndDate: startDate,
    };
  }

  if (key === '6m') {
    const startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const prevStartDate = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    return {
      key: '6m',
      label: 'Last 6 months',
      months: 6,
      granularity: 'month',
      startDate,
      prevStartDate,
      prevEndDate: startDate,
    };
  }

  // 'all'
  const chartStart = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  return {
    key: 'all',
    label: 'All time',
    months: 12,
    granularity: 'month',
    startDate: null,
    chartStartDate: chartStart,
    prevStartDate: null,
    prevEndDate: null,
  };
};

const buildTimelineBuckets = (rangeInfo) => {
  const buckets = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (rangeInfo.granularity === 'day') {
    for (let i = rangeInfo.days - 1; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      buckets.push({ key, label, views: 0, clicks: 0, ctr: 0 });
    }
  } else {
    const months = rangeInfo.months || 6;
    for (let i = months - 1; i >= 0; i -= 1) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      buckets.push({ key, label, views: 0, clicks: 0, ctr: 0 });
    }
  }
  return buckets;
};

const resolveScopedFilters = async ({ marketplace, category }) => {
  let categoryProductIds = null;
  let marketplaceProductIds = null;
  const cleanMarketplace =
    marketplace && marketplace !== 'ALL' ? String(marketplace).trim() : '';
  const cleanCategory = category && category !== 'ALL' ? String(category).trim() : '';

  if (cleanCategory) {
    let catDoc = null;
    if (mongoose.Types.ObjectId.isValid(cleanCategory)) {
      catDoc = await Category.findById(cleanCategory).select('_id').lean();
    } else {
      catDoc = await Category.findOne({ slug: cleanCategory.toLowerCase() }).select('_id').lean();
    }
    if (!catDoc) {
      return { empty: true, productIds: [], marketplaceName: cleanMarketplace };
    }
    const children = await Category.find({ parentCategory: catDoc._id }).select('_id').lean();
    const catIds = [catDoc._id, ...children.map((c) => c._id)];
    categoryProductIds = await Product.distinct('_id', {
      $or: [{ category: { $in: catIds } }, { subcategory: { $in: catIds } }],
    });
    if (!categoryProductIds.length) {
      return { empty: true, productIds: [], marketplaceName: cleanMarketplace };
    }
  }

  if (cleanMarketplace) {
    marketplaceProductIds = await AffiliateLink.distinct('productId', {
      marketplaceName: new RegExp(`^${escapeRegex(cleanMarketplace)}$`, 'i'),
    });
    if (!marketplaceProductIds.length) {
      return { empty: true, productIds: [], marketplaceName: cleanMarketplace };
    }
  }

  let productIds = null;
  if (categoryProductIds && marketplaceProductIds) {
    const allowed = new Set(marketplaceProductIds.map((id) => id.toString()));
    productIds = categoryProductIds.filter((id) => allowed.has(id.toString()));
    if (!productIds.length) {
      return { empty: true, productIds: [], marketplaceName: cleanMarketplace };
    }
  } else if (categoryProductIds) {
    productIds = categoryProductIds;
  } else if (marketplaceProductIds) {
    productIds = marketplaceProductIds;
  }

  return { empty: false, productIds, marketplaceName: cleanMarketplace };
};

const safeCsvCell = (value) => {
  const str = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
};

const toCsv = (headers, rows) => {
  const headerLine = headers.map(safeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(safeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\r\n');
};

const getReferrerHost = (referrer = '') => {
  if (!referrer) return 'Direct';
  try {
    return new URL(referrer).hostname;
  } catch {
    return referrer.slice(0, 80);
  }
};

export const getAnalyticsOverview = asyncHandler(async (req, res) => {
  const rangeInfo = resolveRange(req.query.range);
  const [{ empty, productIds, marketplaceName }, availableMarketplaces, availableCategories] =
    await Promise.all([
      resolveScopedFilters({
        marketplace: req.query.marketplace,
        category: req.query.category,
      }),
      AffiliateLink.distinct('marketplaceName'),
      Category.find({ isActive: true, parentCategory: null })
        .sort({ sortOrder: 1, name: 1 })
        .select('name slug')
        .lean(),
    ]);

  const timeline = buildTimelineBuckets(rangeInfo);

  if (empty) {
    return sendSuccess(res, {
      message: 'Analytics overview fetched',
      data: {
        range: { key: rangeInfo.key, label: rangeInfo.label, granularity: rangeInfo.granularity },
        stats: {
          totalViews: 0,
          totalClicks: 0,
          ctr: 0,
          activeLinks: 0,
          trackedProducts: 0,
          uniqueSessions: 0,
          viewsDelta: null,
          clicksDelta: null,
        },
        timeline,
        byMarketplace: [],
        byDevice: Object.values(DEVICE_CATEGORIES).map((device) => ({
          device,
          clicks: 0,
          share: 0,
        })),
        byCategory: [],
        byBrand: [],
        topProducts: [],
        filters: {
          marketplaces: availableMarketplaces.sort(),
          categories: availableCategories,
        },
      },
    });
  }

  const clickMatch = {};
  const viewMatch = {};
  const linkMatch = { isActive: true };
  const productMatch = { status: PRODUCT_STATUS.PUBLISHED };

  if (rangeInfo.startDate) {
    clickMatch.clickedAt = { $gte: rangeInfo.startDate };
    viewMatch.viewedAt = { $gte: rangeInfo.startDate };
  }
  if (productIds) {
    clickMatch.productId = { $in: productIds };
    viewMatch.productId = { $in: productIds };
    linkMatch.productId = { $in: productIds };
    productMatch._id = { $in: productIds };
  }
  if (marketplaceName) {
    const rx = new RegExp(`^${escapeRegex(marketplaceName)}$`, 'i');
    clickMatch.marketplaceName = rx;
    linkMatch.marketplaceName = rx;
  }

  const chartStart = rangeInfo.chartStartDate || rangeInfo.startDate;
  const chartClickMatch = { ...clickMatch };
  const chartViewMatch = { ...viewMatch };
  if (chartStart) {
    chartClickMatch.clickedAt = { $gte: chartStart };
    chartViewMatch.viewedAt = { $gte: chartStart };
  }

  const dateFmt = rangeInfo.granularity === 'day' ? '%Y-%m-%d' : '%Y-%m';

  const prevClickMatch =
    rangeInfo.prevStartDate && rangeInfo.prevEndDate
      ? {
          ...(productIds ? { productId: { $in: productIds } } : {}),
          ...(marketplaceName
            ? { marketplaceName: new RegExp(`^${escapeRegex(marketplaceName)}$`, 'i') }
            : {}),
          clickedAt: { $gte: rangeInfo.prevStartDate, $lt: rangeInfo.prevEndDate },
        }
      : null;

  const prevViewMatch =
    rangeInfo.prevStartDate && rangeInfo.prevEndDate
      ? {
          ...(productIds ? { productId: { $in: productIds } } : {}),
          viewedAt: { $gte: rangeInfo.prevStartDate, $lt: rangeInfo.prevEndDate },
        }
      : null;

  const [
    totalClicks,
    totalViews,
    prevClicks,
    prevViews,
    activeLinks,
    trackedProducts,
    uniqueViewSessions,
    uniqueClickSessions,
    clicksTimelineAgg,
    viewsTimelineAgg,
    marketplaceClicksAgg,
    marketplaceLinksAgg,
    deviceAgg,
    productClicksAgg,
    productViewsAgg,
  ] = await Promise.all([
    AffiliateClick.countDocuments(clickMatch),
    ProductView.countDocuments(viewMatch),
    prevClickMatch ? AffiliateClick.countDocuments(prevClickMatch) : Promise.resolve(null),
    prevViewMatch ? ProductView.countDocuments(prevViewMatch) : Promise.resolve(null),
    AffiliateLink.countDocuments(linkMatch),
    Product.countDocuments(productMatch),
    ProductView.distinct('anonymousSessionId', {
      ...viewMatch,
      anonymousSessionId: { $ne: '' },
    }),
    AffiliateClick.distinct('anonymousSessionId', {
      ...clickMatch,
      anonymousSessionId: { $ne: '' },
    }),
    AffiliateClick.aggregate([
      { $match: chartClickMatch },
      {
        $group: {
          _id: { $dateToString: { format: dateFmt, date: '$clickedAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    ProductView.aggregate([
      { $match: chartViewMatch },
      {
        $group: {
          _id: { $dateToString: { format: dateFmt, date: '$viewedAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    AffiliateClick.aggregate([
      { $match: clickMatch },
      { $group: { _id: '$marketplaceName', clicks: { $sum: 1 } } },
      { $sort: { clicks: -1 } },
    ]),
    AffiliateLink.aggregate([
      { $match: linkMatch },
      { $group: { _id: '$marketplaceName', activeLinks: { $sum: 1 } } },
    ]),
    AffiliateClick.aggregate([
      { $match: clickMatch },
      { $group: { _id: '$deviceCategory', clicks: { $sum: 1 } } },
    ]),
    AffiliateClick.aggregate([
      { $match: clickMatch },
      { $group: { _id: '$productId', clicks: { $sum: 1 } } },
    ]),
    ProductView.aggregate([
      { $match: viewMatch },
      { $group: { _id: '$productId', views: { $sum: 1 } } },
    ]),
  ]);

  // Populate timeline buckets
  const bucketMap = new Map(timeline.map((b) => [b.key, b]));
  clicksTimelineAgg.forEach((row) => {
    const bucket = bucketMap.get(row._id);
    if (bucket) bucket.clicks = row.count;
  });
  viewsTimelineAgg.forEach((row) => {
    const bucket = bucketMap.get(row._id);
    if (bucket) bucket.views = row.count;
  });
  timeline.forEach((bucket) => {
    bucket.ctr = calcCtr(bucket.clicks, bucket.views);
  });

  // Marketplace breakdown
  const linkCountMap = new Map(marketplaceLinksAgg.map((r) => [r._id, r.activeLinks]));
  const mpSet = new Set([
    ...marketplaceClicksAgg.map((r) => r._id),
    ...marketplaceLinksAgg.map((r) => r._id),
  ]);
  const mpClickMap = new Map(marketplaceClicksAgg.map((r) => [r._id, r.clicks]));
  const byMarketplace = Array.from(mpSet)
    .filter(Boolean)
    .map((name) => {
      const clicks = mpClickMap.get(name) || 0;
      return {
        marketplaceName: name,
        clicks,
        share: totalClicks > 0 ? Number(((clicks / totalClicks) * 100).toFixed(1)) : 0,
        activeLinks: linkCountMap.get(name) || 0,
      };
    })
    .sort((a, b) => b.clicks - a.clicks || b.activeLinks - a.activeLinks);

  // Device breakdown
  const deviceMap = new Map(deviceAgg.map((r) => [r._id || DEVICE_CATEGORIES.OTHER, r.clicks]));
  const byDevice = Object.values(DEVICE_CATEGORIES).map((device) => {
    const clicks = deviceMap.get(device) || 0;
    return {
      device,
      clicks,
      share: totalClicks > 0 ? Number(((clicks / totalClicks) * 100).toFixed(1)) : 0,
    };
  });

  // Per-product merge for top products, categories, and brands
  const prodClickMap = new Map(productClicksAgg.map((r) => [r._id?.toString(), r.clicks]));
  const prodViewMap = new Map(productViewsAgg.map((r) => [r._id?.toString(), r.views]));

  const catalogProducts = await Product.find(productMatch)
    .select('title slug images category brand currentPrice currency viewCount clickCount status')
    .populate('category', 'name slug')
    .populate('brand', 'name slug')
    .lean();

  const categoryAggMap = new Map();
  const brandAggMap = new Map();

  const enrichedProducts = catalogProducts.map((p) => {
    const idStr = p._id.toString();
    const clicks = prodClickMap.get(idStr) || 0;
    const views = prodViewMap.get(idStr) || 0;
    const catKey = p.category?._id?.toString() || 'uncategorized';
    const catName = p.category?.name || 'Uncategorized';
    const brandKey = p.brand?._id?.toString() || 'unbranded';
    const brandName = p.brand?.name || 'Unbranded';

    if (!categoryAggMap.has(catKey)) {
      categoryAggMap.set(catKey, {
        id: catKey,
        name: catName,
        productCount: 0,
        views: 0,
        clicks: 0,
      });
    }
    const catEntry = categoryAggMap.get(catKey);
    catEntry.productCount += 1;
    catEntry.views += views;
    catEntry.clicks += clicks;

    if (p.brand?._id) {
      if (!brandAggMap.has(brandKey)) {
        brandAggMap.set(brandKey, {
          id: brandKey,
          name: brandName,
          productCount: 0,
          views: 0,
          clicks: 0,
        });
      }
      const brandEntry = brandAggMap.get(brandKey);
      brandEntry.productCount += 1;
      brandEntry.views += views;
      brandEntry.clicks += clicks;
    }

    const primaryImage =
      p.images?.find((img) => img.isPrimary)?.url || p.images?.[0]?.url || '';

    return {
      _id: p._id,
      title: p.title,
      slug: p.slug,
      image: primaryImage,
      category: p.category?.name || '—',
      brand: p.brand?.name || '—',
      currentPrice: p.currentPrice,
      currency: p.currency || 'INR',
      views,
      clicks,
      ctr: calcCtr(clicks, views),
      lifetimeViews: p.viewCount || 0,
      lifetimeClicks: p.clickCount || 0,
    };
  });

  // Attach primary marketplace to top products
  const topProductsSorted = enrichedProducts
    .sort((a, b) => b.clicks - a.clicks || b.views - a.views)
    .slice(0, 15);

  const topIds = topProductsSorted.map((p) => p._id);
  const topLinks = topIds.length
    ? await AffiliateLink.find({ productId: { $in: topIds }, isActive: true })
        .sort({ isPrimary: -1, clickCount: -1 })
        .select('productId marketplaceName')
        .lean()
    : [];
  const primaryMpMap = new Map();
  topLinks.forEach((l) => {
    const k = l.productId.toString();
    if (!primaryMpMap.has(k)) primaryMpMap.set(k, l.marketplaceName);
  });

  const topProducts = topProductsSorted.map((p) => ({
    ...p,
    primaryMarketplace: primaryMpMap.get(p._id.toString()) || '—',
  }));

  const byCategory = Array.from(categoryAggMap.values())
    .map((c) => ({ ...c, ctr: calcCtr(c.clicks, c.views) }))
    .sort((a, b) => b.clicks - a.clicks || b.views - a.views)
    .slice(0, 10);

  const byBrand = Array.from(brandAggMap.values())
    .map((b) => ({ ...b, ctr: calcCtr(b.clicks, b.views) }))
    .sort((a, b) => b.clicks - a.clicks || b.views - a.views)
    .slice(0, 10);

  const uniqueSessions = new Set([...uniqueViewSessions, ...uniqueClickSessions]).size;

  return sendSuccess(res, {
    message: 'Analytics overview fetched',
    data: {
      range: { key: rangeInfo.key, label: rangeInfo.label, granularity: rangeInfo.granularity },
      stats: {
        totalViews,
        totalClicks,
        ctr: calcCtr(totalClicks, totalViews),
        activeLinks,
        trackedProducts,
        uniqueSessions,
        viewsDelta: calcPercentDelta(totalViews, prevViews),
        clicksDelta: calcPercentDelta(totalClicks, prevClicks),
      },
      timeline,
      byMarketplace,
      byDevice,
      byCategory,
      byBrand,
      topProducts,
      filters: {
        marketplaces: availableMarketplaces.sort(),
        categories: availableCategories,
      },
    },
  });
});

export const listAnalyticsClicks = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;
  const rangeInfo = resolveRange(req.query.range || '30d');

  const filter = {};
  if (rangeInfo.startDate) {
    filter.clickedAt = { $gte: rangeInfo.startDate };
  }

  const marketplace = String(req.query.marketplace || '').trim();
  if (marketplace && marketplace !== 'ALL') {
    filter.marketplaceName = new RegExp(`^${escapeRegex(marketplace)}$`, 'i');
  }

  const device = String(req.query.device || '').trim().toUpperCase();
  if (device && device !== 'ALL' && Object.values(DEVICE_CATEGORIES).includes(device)) {
    filter.deviceCategory = device;
  }

  const search = String(req.query.search || '').trim();
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    const matchedProducts = await Product.find({ title: rx }).select('_id').lean();
    filter.$or = [
      { marketplaceName: rx },
      { referrer: rx },
      ...(matchedProducts.length
        ? [{ productId: { $in: matchedProducts.map((p) => p._id) } }]
        : []),
    ];
  }

  const [clicksRaw, total] = await Promise.all([
    AffiliateClick.find(filter)
      .sort({ clickedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('productId', 'title slug currentPrice currency')
      .lean(),
    AffiliateClick.countDocuments(filter),
  ]);

  const clicks = clicksRaw.map((c) => ({
    _id: c._id,
    productTitle: c.productId?.title || 'Deleted Product',
    productSlug: c.productId?.slug || null,
    marketplaceName: c.marketplaceName,
    deviceCategory: c.deviceCategory,
    referrerHost: getReferrerHost(c.referrer),
    clickedAt: c.clickedAt,
  }));

  return sendSuccess(res, {
    message: 'Click events fetched',
    data: { clicks },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const exportAnalyticsCsv = asyncHandler(async (req, res) => {
  const type = String(req.query.type || 'products').toLowerCase();
  const rangeInfo = resolveRange(req.query.range || '30d');
  const { empty, productIds, marketplaceName } = await resolveScopedFilters({
    marketplace: req.query.marketplace,
    category: req.query.category,
  });

  const dateStamp = new Date().toISOString().slice(0, 10);
  let csv = '';
  let filename = `analytics-${type}-${rangeInfo.key}-${dateStamp}.csv`;

  if (type === 'clicks') {
    const filter = {};
    if (rangeInfo.startDate) filter.clickedAt = { $gte: rangeInfo.startDate };
    if (productIds) filter.productId = { $in: productIds };
    if (marketplaceName) {
      filter.marketplaceName = new RegExp(`^${escapeRegex(marketplaceName)}$`, 'i');
    }

    const clicks = empty
      ? []
      : await AffiliateClick.find(filter)
          .sort({ clickedAt: -1 })
          .limit(5000)
          .populate('productId', 'title slug')
          .lean();

    csv = toCsv(
      ['Clicked At (ISO)', 'Product', 'Slug', 'Marketplace', 'Device', 'Referrer'],
      clicks.map((c) => [
        c.clickedAt ? new Date(c.clickedAt).toISOString() : '',
        c.productId?.title || 'Deleted Product',
        c.productId?.slug || '',
        c.marketplaceName,
        c.deviceCategory,
        getReferrerHost(c.referrer),
      ])
    );
  } else if (type === 'marketplaces') {
    const clickMatch = {};
    const linkMatch = { isActive: true };
    if (rangeInfo.startDate) clickMatch.clickedAt = { $gte: rangeInfo.startDate };
    if (productIds) {
      clickMatch.productId = { $in: productIds };
      linkMatch.productId = { $in: productIds };
    }
    if (marketplaceName) {
      const rx = new RegExp(`^${escapeRegex(marketplaceName)}$`, 'i');
      clickMatch.marketplaceName = rx;
      linkMatch.marketplaceName = rx;
    }

    const [clicksAgg, linksAgg] = empty
      ? [[], []]
      : await Promise.all([
          AffiliateClick.aggregate([
            { $match: clickMatch },
            { $group: { _id: '$marketplaceName', clicks: { $sum: 1 } } },
            { $sort: { clicks: -1 } },
          ]),
          AffiliateLink.aggregate([
            { $match: linkMatch },
            { $group: { _id: '$marketplaceName', activeLinks: { $sum: 1 } } },
          ]),
        ]);

    const total = clicksAgg.reduce((acc, r) => acc + r.clicks, 0);
    const linksMap = new Map(linksAgg.map((r) => [r._id, r.activeLinks]));
    const clicksMap = new Map(clicksAgg.map((r) => [r._id, r.clicks]));
    const names = Array.from(new Set([...clicksMap.keys(), ...linksMap.keys()])).filter(Boolean);

    csv = toCsv(
      ['Marketplace', 'Clicks', 'Share (%)', 'Active Links'],
      names.map((name) => {
        const clicks = clicksMap.get(name) || 0;
        const share = total > 0 ? Number(((clicks / total) * 100).toFixed(1)) : 0;
        return [name, clicks, share, linksMap.get(name) || 0];
      })
    );
  } else {
    // default: products
    const clickMatch = {};
    const viewMatch = {};
    const productMatch = { status: PRODUCT_STATUS.PUBLISHED };
    if (rangeInfo.startDate) {
      clickMatch.clickedAt = { $gte: rangeInfo.startDate };
      viewMatch.viewedAt = { $gte: rangeInfo.startDate };
    }
    if (productIds) {
      clickMatch.productId = { $in: productIds };
      viewMatch.productId = { $in: productIds };
      productMatch._id = { $in: productIds };
    }
    if (marketplaceName) {
      clickMatch.marketplaceName = new RegExp(`^${escapeRegex(marketplaceName)}$`, 'i');
    }

    const [products, clicksAgg, viewsAgg] = empty
      ? [[], [], []]
      : await Promise.all([
          Product.find(productMatch)
            .populate('category', 'name')
            .populate('brand', 'name')
            .select('title slug currentPrice currency viewCount clickCount category brand')
            .lean(),
          AffiliateClick.aggregate([
            { $match: clickMatch },
            { $group: { _id: '$productId', clicks: { $sum: 1 } } },
          ]),
          ProductView.aggregate([
            { $match: viewMatch },
            { $group: { _id: '$productId', views: { $sum: 1 } } },
          ]),
        ]);

    const cMap = new Map(clicksAgg.map((r) => [r._id?.toString(), r.clicks]));
    const vMap = new Map(viewsAgg.map((r) => [r._id?.toString(), r.views]));

    const rows = products
      .map((p) => {
        const id = p._id.toString();
        const views = vMap.get(id) || 0;
        const clicks = cMap.get(id) || 0;
        return [
          p.title,
          p.slug,
          p.category?.name || '',
          p.brand?.name || '',
          p.currentPrice ?? '',
          p.currency || 'INR',
          views,
          clicks,
          calcCtr(clicks, views),
          p.viewCount || 0,
          p.clickCount || 0,
        ];
      })
      .sort((a, b) => b[7] - a[7] || b[6] - a[6]);

    csv = toCsv(
      [
        'Title',
        'Slug',
        'Category',
        'Brand',
        'Price',
        'Currency',
        'Period Views',
        'Period Clicks',
        'CTR (%)',
        'Lifetime Views',
        'Lifetime Clicks',
      ],
      rows
    );
    filename = `analytics-products-${rangeInfo.key}-${dateStamp}.csv`;
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.status(200).send(csv);
});
