import { Router } from 'express';
import { PERMISSIONS, ROLES } from '../config/constants.js';
import * as contactController from '../controllers/contactController.js';
import { authenticate, authorizeRoles, requirePermissions } from '../middleware/auth.js';
import { publicFormLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  contactMessageSchema,
  idParamSchema,
  updateMessageStatusSchema,
} from '../validators/contentValidator.js';

const router = Router();

// Public contact form submission
router.post('/', publicFormLimiter, validate(contactMessageSchema), contactController.submitContactMessage);

// Protected message management routes
router.use(
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requirePermissions(PERMISSIONS.MESSAGES_MANAGE)
);

router.get('/', contactController.listMessages);
router.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateMessageStatusSchema),
  contactController.updateMessage
);
router.delete('/:id', validate(idParamSchema, 'params'), contactController.deleteMessage);

export default router;
