import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import morgan from 'morgan';
import apiRoutes from './routes/index.js';
import trackingRoutes from './routes/trackingRoutes.js';
import seoRoutes from './routes/seoRoutes.js';
import { globalApiLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { ApiError } from './utils/ApiError.js';
import { sanitizeRequestMiddleware } from './utils/sanitize.js';

export const createApp = () => {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // Strict CORS configuration
  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(ApiError.forbidden(`Origin ${origin} is not allowed by CORS`, 'CORS_DENIED'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Session-Id'],
    })
  );

  // Logging & compression
  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  }
  app.use(compression());

  // Body parsing & cookies
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());

  // Request sanitization
  app.use(sanitizeRequestMiddleware);

  // Public SEO routes (sitemap.xml & robots.txt)
  app.use('/', seoRoutes);

  // Affiliate redirect click tracking (public)
  app.use('/go', trackingRoutes);

  // Rate limiting on API routes
  app.use('/api', globalApiLimiter);

  // Mount REST API
  app.use('/api', apiRoutes);

  // Root check
  app.get('/', (_req, res) => {
    res.json({
      success: true,
      message: 'Affiliate E-Commerce Platform API is running',
      data: { apiBase: '/api' },
    });
  });

  // Centralized 404 & error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
