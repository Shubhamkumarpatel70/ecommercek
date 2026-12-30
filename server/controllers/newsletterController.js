import crypto from 'crypto';
import { Newsletter } from '../models/index.js';
import { logAdminActivity } from '../services/activityLogService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const safeCsvCell = (value) => {
  const str = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
};

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const email = req.body.email.toLowerCase().trim();
  const existing = await Newsletter.findOne({ email });

  if (existing) {
    if (existing.isActive) {
      return sendSuccess(res, {
        message: 'You are already subscribed to our deal alerts!',
        data: { alreadySubscribed: true },
      });
    }
    existing.isActive = true;
    existing.subscribedAt = new Date();
    existing.unsubscribedAt = null;
    await existing.save();
    return sendSuccess(res, {
      message: 'Welcome back! Your newsletter subscription has been reactivated.',
      data: { reactivated: true },
    });
  }

  await Newsletter.create({
    email,
    isActive: true,
    unsubscribeToken: crypto.randomBytes(24).toString('hex'),
    subscribedAt: new Date(),
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Subscribed! You will receive curated deals and updates.',
    data: { subscribed: true },
  });
});

export const unsubscribeNewsletter = asyncHandler(async (req, res) => {
  const token = String(req.query.token || req.body?.token || '').trim();
  if (!token) {
    throw ApiError.badRequest('Unsubscribe token is required');
  }

  const sub = await Newsletter.findOne({ unsubscribeToken: token });
  if (!sub) {
    throw ApiError.notFound('Subscription not found or invalid token');
  }

  if (sub.isActive) {
    sub.isActive = false;
    sub.unsubscribedAt = new Date();
    await sub.save();
  }

  return sendSuccess(res, {
    message: 'You have been unsubscribed from the newsletter.',
  });
});

export const listSubscribers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.status === 'ACTIVE') filter.isActive = true;
  if (req.query.status === 'UNSUBSCRIBED') filter.isActive = false;

  const search = String(req.query.search || '').trim();
  if (search) {
    filter.email = new RegExp(escapeRegex(search), 'i');
  }

  const [subscribers, total, activeCount, unsubscribedCount] = await Promise.all([
    Newsletter.find(filter)
      .sort({ subscribedAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-unsubscribeToken')
      .lean(),
    Newsletter.countDocuments(filter),
    Newsletter.countDocuments({ isActive: true }),
    Newsletter.countDocuments({ isActive: false }),
  ]);

  return sendSuccess(res, {
    message: 'Subscribers fetched',
    data: {
      subscribers,
      stats: {
        total: activeCount + unsubscribedCount,
        active: activeCount,
        unsubscribed: unsubscribedCount,
      },
    },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const exportSubscribersCsv = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status === 'ACTIVE') filter.isActive = true;
  if (req.query.status === 'UNSUBSCRIBED') filter.isActive = false;

  const rows = await Newsletter.find(filter)
    .sort({ subscribedAt: -1 })
    .select('email isActive subscribedAt unsubscribedAt')
    .lean();

  const header = ['Email', 'Status', 'Subscribed At (ISO)', 'Unsubscribed At (ISO)']
    .map(safeCsvCell)
    .join(',');
  const lines = rows.map((r) =>
    [
      r.email,
      r.isActive ? 'ACTIVE' : 'UNSUBSCRIBED',
      r.subscribedAt ? new Date(r.subscribedAt).toISOString() : '',
      r.unsubscribedAt ? new Date(r.unsubscribedAt).toISOString() : '',
    ]
      .map(safeCsvCell)
      .join(',')
  );

  const dateStamp = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="newsletter-subscribers-${dateStamp}.csv"`);
  return res.status(200).send([header, ...lines].join('\r\n'));
});

export const deleteSubscriber = asyncHandler(async (req, res) => {
  const sub = await Newsletter.findById(req.params.id);
  if (!sub) throw ApiError.notFound('Subscriber not found');

  const email = sub.email;
  await sub.deleteOne();

  await logAdminActivity({
    req,
    action: 'NEWSLETTER_SUBSCRIBER_DELETED',
    entityType: 'NEWSLETTER',
    entityId: req.params.id,
    description: `Removed newsletter subscriber ${email}`,
  });

  return sendSuccess(res, {
    message: 'Subscriber removed successfully',
  });
});
