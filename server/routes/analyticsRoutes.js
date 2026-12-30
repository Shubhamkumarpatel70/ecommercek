import { Router } from 'express';
import { PERMISSIONS, ROLES } from '../config/constants.js';
import * as analyticsController from '../controllers/analyticsController.js';
import { authenticate, authorizeRoles, requirePermissions } from '../middleware/auth.js';

const router = Router();

router.use(
  authenticate,
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  requirePermissions(PERMISSIONS.ANALYTICS_VIEW)
);

router.get('/overview', analyticsController.getAnalyticsOverview);
router.get('/clicks', analyticsController.listAnalyticsClicks);
router.get('/export', analyticsController.exportAnalyticsCsv);

export default router;
