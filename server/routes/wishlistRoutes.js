import { Router } from 'express';
import * as wishlistController from '../controllers/wishlistController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', wishlistController.getWishlist);
router.post('/toggle', wishlistController.toggleWishlistItem);
router.post('/merge', wishlistController.mergeGuestWishlist);
router.delete('/:productId', wishlistController.removeWishlistItem);

export default router;
