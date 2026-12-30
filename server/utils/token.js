import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { COOKIE_NAMES } from '../config/constants.js';

const parseDurationToMs = (duration, fallbackMs) => {
  if (!duration) return fallbackMs;
  const match = /^(\d+)([smhd])$/.exec(String(duration).trim());
  if (!match) return fallbackMs;
  const value = Number(match[1]);
  const unit = match[2];
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * multipliers[unit];
};

const getAccessSecret = () => {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('JWT_ACCESS_SECRET must be set and at least 16 characters long.');
  }
  return secret;
};

const getRefreshSecret = () => {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('JWT_REFRESH_SECRET must be set and at least 16 characters long.');
  }
  return secret;
};

export const signAccessToken = (user) => {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      tv: user.tokenVersion ?? 0,
    },
    getAccessSecret(),
    {
      expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
      issuer: 'affiliate-platform',
    }
  );
};

export const signRefreshToken = (user, jti = crypto.randomUUID()) => {
  const token = jwt.sign(
    {
      sub: user._id.toString(),
      jti,
      tv: user.tokenVersion ?? 0,
    },
    getRefreshSecret(),
    {
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
      issuer: 'affiliate-platform',
    }
  );
  return { token, jti };
};

export const verifyAccessToken = (token) => {
  return jwt.verify(token, getAccessSecret(), { issuer: 'affiliate-platform' });
};

export const verifyRefreshToken = (token) => {
  return jwt.verify(token, getRefreshSecret(), { issuer: 'affiliate-platform' });
};

export const generateRandomToken = (bytes = 32) => {
  return crypto.randomBytes(bytes).toString('hex');
};

export const hashToken = (rawToken) => {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
};

export const getBaseCookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  const secure = process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : isProd;
  const sameSite = process.env.COOKIE_SAME_SITE || 'lax';
  const options = {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
  };
  if (process.env.COOKIE_DOMAIN) {
    options.domain = process.env.COOKIE_DOMAIN;
  }
  return options;
};

export const setAuthCookies = (res, accessToken, refreshToken) => {
  const base = getBaseCookieOptions();
  const accessMaxAge = parseDurationToMs(process.env.JWT_ACCESS_EXPIRES_IN, 15 * 60 * 1000);
  const refreshMaxAge = parseDurationToMs(process.env.JWT_REFRESH_EXPIRES_IN, 7 * 24 * 60 * 60 * 1000);

  res.cookie(COOKIE_NAMES.ACCESS_TOKEN, accessToken, {
    ...base,
    maxAge: accessMaxAge,
  });

  res.cookie(COOKIE_NAMES.REFRESH_TOKEN, refreshToken, {
    ...base,
    maxAge: refreshMaxAge,
    path: '/api/auth',
  });
};

export const clearAuthCookies = (res) => {
  const base = getBaseCookieOptions();
  res.clearCookie(COOKIE_NAMES.ACCESS_TOKEN, { ...base, maxAge: 0 });
  res.clearCookie(COOKIE_NAMES.REFRESH_TOKEN, { ...base, path: '/api/auth', maxAge: 0 });
};
