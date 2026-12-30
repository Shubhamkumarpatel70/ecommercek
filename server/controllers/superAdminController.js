import mongoose from 'mongoose';
import { PRODUCT_STATUS, ROLES } from '../config/constants.js';
import { PERMISSION_CATALOG } from '../config/permissions.js';
import {
  AdminActivityLog,
  AffiliateClick,
  AffiliateLink,
  Brand,
  Category,
  Product,
  ProductView,
  User,
  Wishlist,
} from '../models/index.js';
import { logAdminActivity } from '../services/activityLogService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const parsePagination = (query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10));
  return { page, limit, skip: (page - 1) * limit };
};

const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildStatusFilter = (status) => {
  if (!status || status === 'ALL') return {};
  if (status === 'ACTIVE') return { isActive: true, isSuspended: false };
  if (status === 'INACTIVE') return { isActive: false, isSuspended: false };
  if (status === 'SUSPENDED') return { isSuspended: true };
  return {};
};

const buildDaySeries = (days = 7) => {
  const result = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    result.push({ key, label, views: 0, clicks: 0 });
  }
  return result;
};

const buildMonthSeries = (months = 6) => {
  const result = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    result.push({ key, label, views: 0, clicks: 0 });
  }
  return result;
};

export const getOverview = asyncHandler(async (_req, res) => {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setHours(0, 0, 0, 0);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);

  const [
    totalCustomers,
    totalAdmins,
    totalProducts,
    publishedProducts,
    draftProducts,
    pendingProducts,
    totalCategories,
    totalBrands,
    totalAffiliateLinks,
    totalAffiliateClicks,
    totalProductViews,
    mostViewedProducts,
    mostClickedProducts,
    recentActivities,
    weeklyClicksAgg,
    weeklyViewsAgg,
    monthlyClicksAgg,
    monthlyViewsAgg,
  ] = await Promise.all([
    User.countDocuments({ role: ROLES.CUSTOMER }),
    User.countDocuments({ role: ROLES.ADMIN }),
    Product.countDocuments(),
    Product.countDocuments({ status: PRODUCT_STATUS.PUBLISHED }),
    Product.countDocuments({ status: PRODUCT_STATUS.DRAFT }),
    Product.countDocuments({ status: PRODUCT_STATUS.PENDING_APPROVAL }),
    Category.countDocuments(),
    Brand.countDocuments(),
    AffiliateLink.countDocuments(),
    AffiliateClick.countDocuments(),
    ProductView.countDocuments(),
    Product.find()
      .sort({ viewCount: -1, createdAt: -1 })
      .limit(5)
      .select('title slug viewCount clickCount status images currentPrice'),
    Product.find()
      .sort({ clickCount: -1, createdAt: -1 })
      .limit(5)
      .select('title slug viewCount clickCount status images currentPrice'),
    AdminActivityLog.find()
      .sort({ timestamp: -1 })
      .limit(10)
      .populate('adminId', 'name email role'),
    AffiliateClick.aggregate([
      { $match: { clickedAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$clickedAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    ProductView.aggregate([
      { $match: { viewedAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$viewedAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    AffiliateClick.aggregate([
      { $match: { clickedAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$clickedAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    ProductView.aggregate([
      { $match: { viewedAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$viewedAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const weeklyPerformance = buildDaySeries(7);
  const weeklyClickMap = new Map(weeklyClicksAgg.map((i) => [i._id, i.count]));
  const weeklyViewMap = new Map(weeklyViewsAgg.map((i) => [i._id, i.count]));
  weeklyPerformance.forEach((row) => {
    row.clicks = weeklyClickMap.get(row.key) || 0;
    row.views = weeklyViewMap.get(row.key) || 0;
  });

  const monthlyPerformance = buildMonthSeries(6);
  const monthlyClickMap = new Map(monthlyClicksAgg.map((i) => [i._id, i.count]));
  const monthlyViewMap = new Map(monthlyViewsAgg.map((i) => [i._id, i.count]));
  monthlyPerformance.forEach((row) => {
    row.clicks = monthlyClickMap.get(row.key) || 0;
    row.views = monthlyViewMap.get(row.key) || 0;
  });

  return sendSuccess(res, {
    message: 'Super Admin overview fetched',
    data: {
      stats: {
        totalCustomers,
        totalAdmins,
        totalProducts,
        publishedProducts,
        draftProducts,
        pendingProducts,
        totalCategories,
        totalBrands,
        totalAffiliateLinks,
        totalAffiliateClicks,
        totalProductViews,
      },
      mostViewedProducts,
      mostClickedProducts,
      recentActivities,
      weeklyPerformance,
      monthlyPerformance,
    },
  });
});

// ---------------- ADMIN MANAGEMENT ----------------

export const listAdmins = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const search = String(req.query.search || '').trim();
  const status = String(req.query.status || 'ALL').toUpperCase();

  const filter = { role: ROLES.ADMIN, ...buildStatusFilter(status) };
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [admins, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'name email'),
    User.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Administrators fetched',
    data: {
      admins,
      permissionCatalog: PERMISSION_CATALOG,
    },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const createAdmin = asyncHandler(async (req, res) => {
  const { name, email, password, phone, bio, permissions, isActive } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists', 'EMAIL_TAKEN');
  }

  const passwordHash = await User.hashPassword(password);
  const admin = await User.create({
    name,
    email,
    passwordHash,
    phone,
    bio,
    role: ROLES.ADMIN,
    permissions,
    isVerified: true,
    isActive,
    isSuspended: false,
    createdBy: req.user._id,
  });

  await logAdminActivity({
    req,
    action: 'ADMIN_CREATED',
    entityType: 'USER',
    entityId: admin._id,
    description: `Created administrator account for ${admin.email} with ${permissions.length} permission(s)`,
    metadata: { permissions },
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Administrator account created successfully',
    data: { admin: admin.toJSON() },
  });
});

export const getAdminById = asyncHandler(async (req, res) => {
  const admin = await User.findOne({ _id: req.params.id, role: ROLES.ADMIN }).populate(
    'createdBy',
    'name email'
  );
  if (!admin) {
    throw ApiError.notFound('Administrator not found');
  }

  const [activityLogs, productCount] = await Promise.all([
    AdminActivityLog.find({ adminId: admin._id }).sort({ timestamp: -1 }).limit(20),
    Product.countDocuments({ createdBy: admin._id }),
  ]);

  return sendSuccess(res, {
    message: 'Administrator details fetched',
    data: { admin, activityLogs, productCount },
  });
});

export const updateAdmin = asyncHandler(async (req, res) => {
  const admin = await User.findOne({ _id: req.params.id, role: ROLES.ADMIN });
  if (!admin) {
    throw ApiError.notFound('Administrator not found');
  }

  const { name, email, phone, bio, permissions } = req.body;

  if (email && email !== admin.email) {
    const duplicate = await User.findOne({ email, _id: { $ne: admin._id } });
    if (duplicate) {
      throw ApiError.conflict('Another account already uses this email address', 'EMAIL_TAKEN');
    }
    admin.email = email;
  }

  if (name !== undefined) admin.name = name;
  if (phone !== undefined) admin.phone = phone;
  if (bio !== undefined) admin.bio = bio;
  if (permissions !== undefined) admin.permissions = permissions;

  await admin.save();

  await logAdminActivity({
    req,
    action: 'ADMIN_UPDATED',
    entityType: 'USER',
    entityId: admin._id,
    description: `Updated administrator account ${admin.email}`,
    metadata: { updatedFields: Object.keys(req.body) },
  });

  return sendSuccess(res, {
    message: 'Administrator updated successfully',
    data: { admin: admin.toJSON() },
  });
});

export const updateAdminPermissions = asyncHandler(async (req, res) => {
  const admin = await User.findOne({ _id: req.params.id, role: ROLES.ADMIN });
  if (!admin) {
    throw ApiError.notFound('Administrator not found');
  }

  const previousPermissions = [...(admin.permissions || [])];
  admin.permissions = req.body.permissions;
  await admin.save();

  await logAdminActivity({
    req,
    action: 'ADMIN_PERMISSIONS_UPDATED',
    entityType: 'USER',
    entityId: admin._id,
    description: `Updated permissions for ${admin.email} (${previousPermissions.length} -> ${admin.permissions.length})`,
    metadata: { previousPermissions, newPermissions: admin.permissions },
  });

  return sendSuccess(res, {
    message: 'Administrator permissions updated',
    data: { admin: admin.toJSON() },
  });
});

export const updateAdminStatus = asyncHandler(async (req, res) => {
  const { status, reason } = req.body;
  const admin = await User.findOne({ _id: req.params.id, role: ROLES.ADMIN }).select(
    '+refreshTokens +tokenVersion'
  );
  if (!admin) {
    throw ApiError.notFound('Administrator not found');
  }

  if (status === 'ACTIVE') {
    admin.isActive = true;
    admin.isSuspended = false;
    admin.suspensionReason = '';
  } else if (status === 'INACTIVE') {
    admin.isActive = false;
    admin.isSuspended = false;
    admin.suspensionReason = reason || '';
    admin.refreshTokens = [];
    admin.tokenVersion = (admin.tokenVersion || 0) + 1;
  } else if (status === 'SUSPENDED') {
    admin.isActive = false;
    admin.isSuspended = true;
    admin.suspensionReason = reason || 'Suspended by Super Admin';
    admin.refreshTokens = [];
    admin.tokenVersion = (admin.tokenVersion || 0) + 1;
  }

  await admin.save();

  await logAdminActivity({
    req,
    action: `ADMIN_${status}`,
    entityType: 'USER',
    entityId: admin._id,
    description: `Set administrator ${admin.email} status to ${status}${reason ? `: ${reason}` : ''}`,
    metadata: { status, reason },
  });

  return sendSuccess(res, {
    message: `Administrator status set to ${status}`,
    data: { admin: admin.toJSON() },
  });
});

export const resetAdminPassword = asyncHandler(async (req, res) => {
  const admin = await User.findOne({ _id: req.params.id, role: ROLES.ADMIN }).select(
    '+passwordHash +refreshTokens +tokenVersion'
  );
  if (!admin) {
    throw ApiError.notFound('Administrator not found');
  }

  admin.passwordHash = await User.hashPassword(req.body.password);
  admin.failedLoginAttempts = 0;
  admin.lockUntil = null;
  admin.refreshTokens = [];
  admin.tokenVersion = (admin.tokenVersion || 0) + 1;
  await admin.save();

  await logAdminActivity({
    req,
    action: 'ADMIN_PASSWORD_RESET',
    entityType: 'USER',
    entityId: admin._id,
    description: `Reset password for administrator ${admin.email}`,
  });

  return sendSuccess(res, {
    message: 'Administrator password reset successfully. Active sessions have been revoked.',
  });
});

export const deleteAdmin = asyncHandler(async (req, res) => {
  const admin = await User.findOne({ _id: req.params.id, role: ROLES.ADMIN });
  if (!admin) {
    throw ApiError.notFound('Administrator not found');
  }

  const deletedEmail = admin.email;
  await admin.deleteOne();

  await logAdminActivity({
    req,
    action: 'ADMIN_DELETED',
    entityType: 'USER',
    entityId: req.params.id,
    description: `Deleted administrator account ${deletedEmail}`,
  });

  return sendSuccess(res, {
    message: 'Administrator account deleted successfully',
  });
});

// ---------------- CUSTOMER MANAGEMENT ----------------

export const listCustomers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const search = String(req.query.search || '').trim();
  const status = String(req.query.status || 'ALL').toUpperCase();

  const filter = { role: ROLES.CUSTOMER, ...buildStatusFilter(status) };
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [customers, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  const customerIds = customers.map((c) => c._id);
  const wishlists = await Wishlist.find({ userId: { $in: customerIds } })
    .select('userId productIds')
    .lean();
  const wishlistCountMap = new Map(
    wishlists.map((w) => [w.userId.toString(), w.productIds?.length || 0])
  );

  const enriched = customers.map((c) => ({
    ...c,
    wishlistCount: wishlistCountMap.get(c._id.toString()) || 0,
  }));

  return sendSuccess(res, {
    message: 'Customers fetched',
    data: { customers: enriched },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const getCustomerById = asyncHandler(async (req, res) => {
  const customer = await User.findOne({ _id: req.params.id, role: ROLES.CUSTOMER }).populate(
    'recentlyViewed.product',
    'title slug images currentPrice'
  );
  if (!customer) {
    throw ApiError.notFound('Customer not found');
  }

  const wishlist = await Wishlist.findOne({ userId: customer._id }).populate(
    'productIds',
    'title slug images currentPrice status'
  );

  return sendSuccess(res, {
    message: 'Customer profile fetched',
    data: {
      customer,
      wishlistItems: wishlist?.productIds || [],
    },
  });
});

export const updateCustomerStatus = asyncHandler(async (req, res) => {
  const { status, reason } = req.body;
  const customer = await User.findOne({ _id: req.params.id, role: ROLES.CUSTOMER }).select(
    '+refreshTokens +tokenVersion'
  );
  if (!customer) {
    throw ApiError.notFound('Customer not found');
  }

  if (status === 'ACTIVE') {
    customer.isActive = true;
    customer.isSuspended = false;
    customer.suspensionReason = '';
  } else if (status === 'INACTIVE') {
    customer.isActive = false;
    customer.isSuspended = false;
    customer.suspensionReason = reason || '';
    customer.refreshTokens = [];
    customer.tokenVersion = (customer.tokenVersion || 0) + 1;
  } else if (status === 'SUSPENDED') {
    customer.isActive = false;
    customer.isSuspended = true;
    customer.suspensionReason = reason || 'Suspended by Super Admin';
    customer.refreshTokens = [];
    customer.tokenVersion = (customer.tokenVersion || 0) + 1;
  }

  await customer.save();

  await logAdminActivity({
    req,
    action: `CUSTOMER_${status}`,
    entityType: 'USER',
    entityId: customer._id,
    description: `Set customer ${customer.email} status to ${status}${reason ? `: ${reason}` : ''}`,
    metadata: { status, reason },
  });

  return sendSuccess(res, {
    message: `Customer status set to ${status}`,
    data: { customer: customer.toJSON() },
  });
});

export const deleteCustomer = asyncHandler(async (req, res) => {
  const customer = await User.findOne({ _id: req.params.id, role: ROLES.CUSTOMER });
  if (!customer) {
    throw ApiError.notFound('Customer not found');
  }

  const email = customer.email;
  await Promise.all([Wishlist.deleteOne({ userId: customer._id }), customer.deleteOne()]);

  await logAdminActivity({
    req,
    action: 'CUSTOMER_DELETED',
    entityType: 'USER',
    entityId: req.params.id,
    description: `Deleted customer account ${email}`,
  });

  return sendSuccess(res, {
    message: 'Customer account deleted successfully',
  });
});

// ---------------- ACTIVITY LOGS ----------------

export const listActivityLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const search = String(req.query.search || '').trim();
  const action = String(req.query.action || '').trim();
  const entityType = String(req.query.entityType || '').trim();
  const adminId = String(req.query.adminId || '').trim();

  const filter = {};
  if (action && action !== 'ALL') filter.action = action;
  if (entityType && entityType !== 'ALL') filter.entityType = entityType;
  if (adminId && mongoose.Types.ObjectId.isValid(adminId)) filter.adminId = adminId;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ description: rx }, { action: rx }, { entityType: rx }];
  }

  const [logs, total, distinctActions] = await Promise.all([
    AdminActivityLog.find(filter)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .populate('adminId', 'name email role'),
    AdminActivityLog.countDocuments(filter),
    AdminActivityLog.distinct('action'),
  ]);

  return sendSuccess(res, {
    message: 'Activity logs fetched',
    data: {
      logs,
      availableActions: distinctActions.sort(),
    },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});
