import { Router } from 'express';
import { PERMISSIONS, ROLES } from '../config/constants.js';
import * as brandController from '../controllers/brandController.js';
import {
  authenticate,
  authorizeRoles,
  optionalAuth,
  requirePermissions,
} from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createBrandSchema,
  objectIdParamSchema,
  updateBrandSchema,
} from '../validators/catalogValidator.js';

const router = Router();

router.get('/', optionalAuth, brandController.listBrands);
router.get('/:slug', brandController.getBrandBySlug);

router.post(
  '/',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requirePermissions(PERMISSIONS.BRANDS_MANAGE),
  validate(createBrandSchema),
  brandController.createBrand
);
router.patch(
  '/:id',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requirePermissions(PERMISSIONS.BRANDS_MANAGE),
  validate(objectIdParamSchema, 'params'),
  validate(updateBrandSchema),
  brandController.updateBrand
);
router.delete(
  '/:id',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requirePermissions(PERMISSIONS.BRANDS_MANAGE),
  validate(objectIdParamSchema, 'params'),
  brandController.deleteBrand
);

export default router;
