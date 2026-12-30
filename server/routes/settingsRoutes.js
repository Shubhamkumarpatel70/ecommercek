import { Router } from 'express';
import { PERMISSIONS, ROLES } from '../config/constants.js';
import { getPublicSettings } from '../controllers/publicController.js';
import * as settingsController from '../controllers/settingsController.js';
import { authenticate, authorizeRoles, requirePermissions } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateSettingsSchema } from '../validators/contentValidator.js';

const router = Router();

// Public site settings
router.get('/public', getPublicSettings);

// Protected settings management
router.use(
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requirePermissions(PERMISSIONS.SETTINGS_MANAGE)
);

router.get('/', settingsController.getSettings);
router.patch('/', validate(updateSettingsSchema), settingsController.updateSettings);

export default router;
