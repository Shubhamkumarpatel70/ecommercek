import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { authLimiter, passwordResetLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
  verifyEmailSchema,
} from '../validators/authValidator.js';

const router = Router();

// Public authentication endpoints
router.post('/register', authLimiter, validate(registerSchema), authController.register);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/admin/login', authLimiter, validate(loginSchema), authController.adminLogin);
router.post(
  '/super-admin/login',
  authLimiter,
  validate(loginSchema),
  authController.superAdminLogin
);
router.post('/refresh', authController.refreshSession);
router.post('/logout', authController.logout);

router.post(
  '/forgot-password',
  passwordResetLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword
);
router.post(
  '/reset-password',
  passwordResetLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword
);
router.post('/verify-email', validate(verifyEmailSchema), authController.verifyEmail);

// Authenticated account endpoints
router.get('/me', authenticate, authController.getCurrentUser);
router.patch('/profile', authenticate, validate(updateProfileSchema), authController.updateProfile);
router.patch(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  authController.changePassword
);
router.post(
  '/resend-verification',
  authenticate,
  passwordResetLimiter,
  authController.resendVerification
);

export default router;
