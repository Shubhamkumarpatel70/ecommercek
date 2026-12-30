import { AdminActivityLog } from '../models/AdminActivityLog.js';

export const logAdminActivity = async ({
  req = null,
  admin = null,
  action,
  entityType,
  entityId = '',
  description,
  metadata = {},
}) => {
  const actor = admin || req?.user;
  if (!actor?._id) return null;

  try {
    return await AdminActivityLog.create({
      adminId: actor._id,
      adminRole: actor.role,
      action,
      entityType,
      entityId: entityId ? String(entityId) : '',
      description,
      metadata,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '',
      timestamp: new Date(),
    });
  } catch (err) {
    console.error('[AUDIT] Failed to write admin activity log:', err.message);
    return null;
  }
};
