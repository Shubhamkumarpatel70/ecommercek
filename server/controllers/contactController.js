import { MESSAGE_STATUS } from '../config/constants.js';
import { ContactMessage } from '../models/index.js';
import { logAdminActivity } from '../services/activityLogService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const submitContactMessage = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;
  const doc = await ContactMessage.create({
    name,
    email: email.toLowerCase(),
    subject,
    message,
    status: MESSAGE_STATUS.NEW,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Thank you for reaching out! We have received your message.',
    data: { id: doc._id },
  });
});

export const listMessages = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const filter = {};
  const status = String(req.query.status || '').toUpperCase();
  if (status && status !== 'ALL' && Object.values(MESSAGE_STATUS).includes(status)) {
    filter.status = status;
  }

  const search = String(req.query.search || '').trim();
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { subject: rx }, { message: rx }];
  }

  const [messages, total, countsAgg] = await Promise.all([
    ContactMessage.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ContactMessage.countDocuments(filter),
    ContactMessage.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);

  const counts = {
    ALL: 0,
    NEW: 0,
    READ: 0,
    REPLIED: 0,
    ARCHIVED: 0,
  };
  countsAgg.forEach((row) => {
    counts[row._id] = row.count;
    counts.ALL += row.count;
  });

  return sendSuccess(res, {
    message: 'Messages fetched',
    data: { messages, counts },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const updateMessage = asyncHandler(async (req, res) => {
  const doc = await ContactMessage.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Message not found');

  const { status, adminNotes } = req.body;
  if (status !== undefined) {
    doc.status = status;
    if (status === MESSAGE_STATUS.REPLIED && !doc.repliedAt) {
      doc.repliedAt = new Date();
    }
  }
  if (adminNotes !== undefined) {
    doc.adminNotes = adminNotes;
  }

  await doc.save();

  await logAdminActivity({
    req,
    action: 'CONTACT_MESSAGE_UPDATED',
    entityType: 'MESSAGE',
    entityId: doc._id,
    description: `Updated message "${doc.subject}" to ${doc.status}`,
  });

  return sendSuccess(res, {
    message: 'Message updated successfully',
    data: { message: doc },
  });
});

export const deleteMessage = asyncHandler(async (req, res) => {
  const doc = await ContactMessage.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Message not found');

  const subject = doc.subject;
  await doc.deleteOne();

  await logAdminActivity({
    req,
    action: 'CONTACT_MESSAGE_DELETED',
    entityType: 'MESSAGE',
    entityId: req.params.id,
    description: `Deleted message "${subject}"`,
  });

  return sendSuccess(res, {
    message: 'Message deleted successfully',
  });
});
