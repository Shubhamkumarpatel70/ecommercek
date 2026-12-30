import { Router } from 'express';
import { redirectAffiliateLink } from '../controllers/trackingController.js';
import { clickTrackingLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.get('/:linkId', clickTrackingLimiter, redirectAffiliateLink);

export default router;
