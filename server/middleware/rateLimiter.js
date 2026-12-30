import rateLimit from 'express-rate-limit';
import { ApiError } from '../utils/ApiError.js';

const createLimiter = ({ windowMs, max, message }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, _res, next) => next(ApiError.tooManyRequests(message)),
  });

export const globalApiLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 400,
  message: 'Too many requests from this IP. Please try again later.',
});

export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});

export const passwordResetLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: 'Too many password reset requests. Please try again later.',
});

export const publicFormLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many form submissions. Please wait a few minutes.',
});

export const clickTrackingLimiter = createLimiter({
  windowMs: 1 * 60 * 1000,
  max: 60,
  message: 'Too many redirect requests. Please wait a moment.',
});
