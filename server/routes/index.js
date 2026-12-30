import { Router } from 'express';
import mongoose from 'mongoose';
import authRoutes from './authRoutes.js';
import accessRoutes from './accessRoutes.js';
import superAdminRoutes from './superAdminRoutes.js';
import adminRoutes from './adminRoutes.js';
import categoryRoutes from './categoryRoutes.js';
import brandRoutes from './brandRoutes.js';
import productRoutes from './productRoutes.js';
import mediaRoutes from './mediaRoutes.js';
import affiliateLinkRoutes from './affiliateLinkRoutes.js';
import wishlistRoutes from './wishlistRoutes.js';
import userRoutes from './userRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import bannerRoutes from './bannerRoutes.js';
import contactRoutes from './contactRoutes.js';
import newsletterRoutes from './newsletterRoutes.js';
import settingsRoutes from './settingsRoutes.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.get('/health', (_req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return sendSuccess(res, {
    message: 'API is healthy',
    data: {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      database: dbStates[mongoose.connection.readyState] || 'unknown',
      timestamp: new Date().toISOString(),
    },
  });
});

router.get('/health/ready', (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  if (!connected) {
    return res.status(503).json({
      success: false,
      message: 'Database not ready',
      data: { ready: false, databaseReadyState: mongoose.connection.readyState },
    });
  }
  return sendSuccess(res, {
    message: 'API is ready',
    data: { ready: true, database: 'connected' },
  });
});

router.use('/auth', authRoutes);
router.use('/access', accessRoutes);
router.use('/super-admin', superAdminRoutes);
router.use('/admin', adminRoutes);
router.use('/categories', categoryRoutes);
router.use('/brands', brandRoutes);
router.use('/products', productRoutes);
router.use('/media', mediaRoutes);
router.use('/affiliate-links', affiliateLinkRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/users', userRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/banners', bannerRoutes);
router.use('/contact', contactRoutes);
router.use('/newsletter', newsletterRoutes);
router.use('/settings', settingsRoutes);

export default router;
