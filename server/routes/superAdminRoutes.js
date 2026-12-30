import { Router } from 'express';
import { ROLES } from '../config/constants.js';
import * as superAdminController from '../controllers/superAdminController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createAdminSchema,
  objectIdParamSchema,
  resetAdminPasswordSchema,
  updateAdminSchema,
  updatePermissionsSchema,
  updateUserStatusSchema,
} from '../validators/superAdminValidator.js';

const router = Router();

// Every Super Admin API requires authentication + SUPER_ADMIN role
router.use(authenticate, authorizeRoles(ROLES.SUPER_ADMIN));

// Overview
router.get('/overview', superAdminController.getOverview);

// Admin Management
router.get('/admins', superAdminController.listAdmins);
router.post('/admins', validate(createAdminSchema), superAdminController.createAdmin);
router.get(
  '/admins/:id',
  validate(objectIdParamSchema, 'params'),
  superAdminController.getAdminById
);
router.patch(
  '/admins/:id',
  validate(objectIdParamSchema, 'params'),
  validate(updateAdminSchema),
  superAdminController.updateAdmin
);
router.patch(
  '/admins/:id/permissions',
  validate(objectIdParamSchema, 'params'),
  validate(updatePermissionsSchema),
  superAdminController.updateAdminPermissions
);
router.patch(
  '/admins/:id/status',
  validate(objectIdParamSchema, 'params'),
  validate(updateUserStatusSchema),
  superAdminController.updateAdminStatus
);
router.post(
  '/admins/:id/reset-password',
  validate(objectIdParamSchema, 'params'),
  validate(resetAdminPasswordSchema),
  superAdminController.resetAdminPassword
);
router.delete(
  '/admins/:id',
  validate(objectIdParamSchema, 'params'),
  superAdminController.deleteAdmin
);

// Customer Management
router.get('/customers', superAdminController.listCustomers);
router.get(
  '/customers/:id',
  validate(objectIdParamSchema, 'params'),
  superAdminController.getCustomerById
);
router.patch(
  '/customers/:id/status',
  validate(objectIdParamSchema, 'params'),
  validate(updateUserStatusSchema),
  superAdminController.updateCustomerStatus
);
router.delete(
  '/customers/:id',
  validate(objectIdParamSchema, 'params'),
  superAdminController.deleteCustomer
);

// Activity Logs
router.get('/activity-logs', superAdminController.listActivityLogs);

export default router;
