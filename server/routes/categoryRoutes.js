import { Router } from 'express';
import { PERMISSIONS, ROLES } from '../config/constants.js';
import * as categoryController from '../controllers/categoryController.js';
import {
  authenticate,
  authorizeRoles,
  optionalAuth,
  requirePermissions,
} from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createCategorySchema,
  objectIdParamSchema,
  updateCategorySchema,
} from '../validators/catalogValidator.js';

const router = Router();

router.get('/', optionalAuth, categoryController.listCategories);
router.get('/:slug', categoryController.getCategoryBySlug);

router.post(
  '/',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requirePermissions(PERMISSIONS.CATEGORIES_MANAGE),
  validate(createCategorySchema),
  categoryController.createCategory
);
router.patch(
  '/:id',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requirePermissions(PERMISSIONS.CATEGORIES_MANAGE),
  validate(objectIdParamSchema, 'params'),
  validate(updateCategorySchema),
  categoryController.updateCategory
);
router.delete(
  '/:id',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requirePermissions(PERMISSIONS.CATEGORIES_MANAGE),
  validate(objectIdParamSchema, 'params'),
  categoryController.deleteCategory
);

export default router;
