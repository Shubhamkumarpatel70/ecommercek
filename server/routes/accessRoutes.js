import { Router } from 'express';
import { PERMISSION_CATALOG } from '../config/permissions.js';
import { PERMISSIONS, ROLES } from '../config/constants.js';
import { authenticate, authorizeRoles, requirePermissions } from '../middleware/auth.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

// Permission metadata (accessible to Admins and Super Admins)
router.get(
  '/permissions',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  (req, res) => {
    return sendSuccess(res, {
      message: 'Permission catalog fetched',
      data: {
        role: req.user.role,
        grantedPermissions:
          req.user.role === ROLES.SUPER_ADMIN
            ? PERMISSION_CATALOG.map((p) => p.key)
            : req.user.permissions,
        catalog: PERMISSION_CATALOG,
      },
    });
  }
);

// Verified role/permission gate endpoints for RBAC checks
router.get(
  '/customer/check',
  authenticate,
  authorizeRoles(ROLES.CUSTOMER, ROLES.ADMIN, ROLES.SUPER_ADMIN),
  (req, res) => {
    return sendSuccess(res, {
      message: 'Customer access verified',
      data: { role: req.user.role },
    });
  }
);

router.get(
  '/admin/check',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  (req, res) => {
    return sendSuccess(res, {
      message: 'Admin access verified',
      data: { role: req.user.role, permissions: req.user.permissions },
    });
  }
);

router.get(
  '/admin/check/products-publish',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requirePermissions(PERMISSIONS.PRODUCTS_PUBLISH),
  (req, res) => {
    return sendSuccess(res, {
      message: 'products.publish permission verified',
      data: { role: req.user.role },
    });
  }
);

router.get(
  '/super-admin/check',
  authenticate,
  authorizeRoles(ROLES.SUPER_ADMIN),
  (req, res) => {
    return sendSuccess(res, {
      message: 'Super Admin access verified',
      data: { role: req.user.role },
    });
  }
);

export default router;
