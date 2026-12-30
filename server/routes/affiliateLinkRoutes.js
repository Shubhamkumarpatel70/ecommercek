import { Router } from 'express';
import { PERMISSIONS, ROLES } from '../config/constants.js';
import * as linkController from '../controllers/affiliateLinkController.js';
import { authenticate, authorizeRoles, requireAnyPermission } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createAffiliateLinkSchema,
  linkIdParamSchema,
  productIdParamSchema,
  updateAffiliateLinkSchema,
} from '../validators/affiliateLinkValidator.js';

const router = Router();

router.use(
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requireAnyPermission(
    PERMISSIONS.PRODUCTS_CREATE,
    PERMISSIONS.PRODUCTS_EDIT,
    PERMISSIONS.PRODUCTS_PUBLISH
  )
);

router.get(
  '/product/:productId',
  validate(productIdParamSchema, 'params'),
  linkController.listProductLinks
);
router.post('/sync-all-prices', linkController.syncAllPrices);
router.post('/', validate(createAffiliateLinkSchema), linkController.createAffiliateLink);
router.post(
  '/:id/refresh-price',
  validate(linkIdParamSchema, 'params'),
  linkController.refreshLinkPrice
);
router.patch(
  '/:id',
  validate(linkIdParamSchema, 'params'),
  validate(updateAffiliateLinkSchema),
  linkController.updateAffiliateLink
);
router.delete('/:id', validate(linkIdParamSchema, 'params'), linkController.deleteAffiliateLink);

export default router;
