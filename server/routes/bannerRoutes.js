import { Router } from 'express';
import { PERMISSIONS, ROLES } from '../config/constants.js';
import * as bannerController from '../controllers/bannerController.js';
import { listPublicBanners } from '../controllers/publicController.js';
import { authenticate, authorizeRoles, requirePermissions } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createBannerSchema,
  idParamSchema,
  updateBannerSchema,
} from '../validators/contentValidator.js';

const router = Router();

// Public active banners
router.get('/', listPublicBanners);

// Protected management routes
router.use(
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requirePermissions(PERMISSIONS.BANNERS_MANAGE)
);

router.get('/manage', bannerController.listManagedBanners);
router.post('/', validate(createBannerSchema), bannerController.createBanner);
router.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateBannerSchema),
  bannerController.updateBanner
);
router.delete('/:id', validate(idParamSchema, 'params'), bannerController.deleteBanner);

export default router;
