import { Router } from 'express';
import { PERMISSIONS, ROLES } from '../config/constants.js';
import * as productController from '../controllers/productController.js';
import * as publicController from '../controllers/publicController.js';
import {
  authenticate,
  authorizeRoles,
  optionalAuth,
  requireAnyPermission,
  requirePermissions,
} from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createProductSchema,
  featuredToggleSchema,
  productIdParamSchema,
  publishToggleSchema,
  rejectProductSchema,
  updateProductSchema,
} from '../validators/productValidator.js';
import { importProductUrlSchema } from '../validators/affiliateLinkValidator.js';

const router = Router();

// Public Product Discovery Endpoints
router.get('/', publicController.listPublicProducts);
router.get('/home', publicController.getHomeData);
router.get('/suggestions', publicController.searchSuggestions);
router.get('/by-ids', publicController.getProductsByIds);
router.get('/slug/:slug', optionalAuth, publicController.getPublicProductBySlug);

// Admin / Super Admin Product Management Endpoints
router.get(
  '/manage',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requireAnyPermission(
    PERMISSIONS.PRODUCTS_CREATE,
    PERMISSIONS.PRODUCTS_EDIT,
    PERMISSIONS.PRODUCTS_DELETE,
    PERMISSIONS.PRODUCTS_PUBLISH
  ),
  productController.listManagedProducts
);

router.post(
  '/import-url',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requireAnyPermission(PERMISSIONS.PRODUCTS_CREATE, PERMISSIONS.PRODUCTS_EDIT),
  validate(importProductUrlSchema),
  productController.importProductUrl
);

router.get(
  '/manage/:id',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  validate(productIdParamSchema, 'params'),
  productController.getManagedProductById
);

router.post(
  '/',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requirePermissions(PERMISSIONS.PRODUCTS_CREATE),
  validate(createProductSchema),
  productController.createProduct
);

router.patch(
  '/:id',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requirePermissions(PERMISSIONS.PRODUCTS_EDIT),
  validate(productIdParamSchema, 'params'),
  validate(updateProductSchema),
  productController.updateProduct
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requirePermissions(PERMISSIONS.PRODUCTS_DELETE),
  validate(productIdParamSchema, 'params'),
  productController.deleteProduct
);

router.post(
  '/:id/submit',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requireAnyPermission(PERMISSIONS.PRODUCTS_CREATE, PERMISSIONS.PRODUCTS_EDIT),
  validate(productIdParamSchema, 'params'),
  productController.submitForApproval
);

router.post(
  '/:id/approve',
  authenticate,
  authorizeRoles(ROLES.SUPER_ADMIN),
  validate(productIdParamSchema, 'params'),
  productController.approveProduct
);

router.post(
  '/:id/reject',
  authenticate,
  authorizeRoles(ROLES.SUPER_ADMIN),
  validate(productIdParamSchema, 'params'),
  validate(rejectProductSchema),
  productController.rejectProduct
);

router.patch(
  '/:id/publish',
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requirePermissions(PERMISSIONS.PRODUCTS_PUBLISH),
  validate(productIdParamSchema, 'params'),
  validate(publishToggleSchema),
  productController.togglePublish
);

router.patch(
  '/:id/featured',
  authenticate,
  authorizeRoles(ROLES.SUPER_ADMIN),
  validate(productIdParamSchema, 'params'),
  validate(featuredToggleSchema),
  productController.toggleFeatured
);

export default router;
