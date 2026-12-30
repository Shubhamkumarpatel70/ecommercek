import { Router } from 'express';
import { PERMISSIONS, ROLES } from '../config/constants.js';
import * as newsletterController from '../controllers/newsletterController.js';
import { authenticate, authorizeRoles, requirePermissions } from '../middleware/auth.js';
import { publicFormLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema, newsletterSubscribeSchema } from '../validators/contentValidator.js';

const router = Router();

// Public subscribe & unsubscribe
router.post(
  '/subscribe',
  publicFormLimiter,
  validate(newsletterSubscribeSchema),
  newsletterController.subscribeNewsletter
);
router.get('/unsubscribe', publicFormLimiter, newsletterController.unsubscribeNewsletter);
router.post('/unsubscribe', publicFormLimiter, newsletterController.unsubscribeNewsletter);

// Protected subscriber management routes
router.use(
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requirePermissions(PERMISSIONS.NEWSLETTER_MANAGE)
);

router.get('/', newsletterController.listSubscribers);
router.get('/export', newsletterController.exportSubscribersCsv);
router.delete('/:id', validate(idParamSchema, 'params'), newsletterController.deleteSubscriber);

export default router;
