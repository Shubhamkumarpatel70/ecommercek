import { Router } from 'express';
import { ROLES } from '../config/constants.js';
import { getAdminOverview } from '../controllers/adminController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN));

router.get('/overview', getAdminOverview);

export default router;
