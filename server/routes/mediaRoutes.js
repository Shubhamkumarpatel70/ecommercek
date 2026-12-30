import { Router } from 'express';
import { ROLES } from '../config/constants.js';
import * as mediaController from '../controllers/mediaController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { uploadMultipleImages, uploadSingleImage } from '../middleware/upload.js';

const router = Router();

router.use(authenticate);

router.get(
  '/status',
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  mediaController.getMediaStatus
);

router.post('/avatar', uploadSingleImage, mediaController.uploadAvatar);

router.post(
  '/upload',
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  uploadSingleImage,
  mediaController.uploadSingle
);

router.post(
  '/upload-multiple',
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  uploadMultipleImages,
  mediaController.uploadMultiple
);

router.delete(
  '/:publicId(*)',
  authorizeRoles(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  mediaController.deleteImage
);

export default router;
