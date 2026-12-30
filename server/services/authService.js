import { ROLES, TOKEN_EXPIRY_MS } from '../config/constants.js';
import { User } from '../models/User.js';
import { Wishlist } from '../models/Wishlist.js';
import { ApiError } from '../utils/ApiError.js';
import {
  generateRandomToken,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/token.js';
import { sendPasswordResetEmail, sendVerificationEmail } from './emailService.js';

const MAX_REFRESH_SESSIONS = 5;

const getClientUrl = () => (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');

const issueTokensAndPersist = async (user, userAgent = '') => {
  const accessToken = signAccessToken(user);
  const { token: refreshToken, jti } = signRefreshToken(user);
  const decoded = verifyRefreshToken(refreshToken);

  const now = new Date();
  const validTokens = (user.refreshTokens || []).filter((t) => t.expiresAt > now);
  validTokens.push({
    jti,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(decoded.exp * 1000),
    createdAt: now,
    userAgent: String(userAgent || '').slice(0, 250),
  });

  // Keep only the most recent N sessions
  user.refreshTokens = validTokens.slice(-MAX_REFRESH_SESSIONS);
  user.lastLoginAt = now;
  await user.save();

  return { accessToken, refreshToken };
};

export const registerCustomer = async ({ name, email, password, userAgent = '' }) => {
  const existing = await User.findOne({ email });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists', 'EMAIL_TAKEN');
  }

  const passwordHash = await User.hashPassword(password);
  const rawVerifyToken = generateRandomToken(32);

  // Public registration can ONLY create CUSTOMER accounts
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: ROLES.CUSTOMER,
    permissions: [],
    isVerified: false,
    isActive: true,
    emailVerificationTokenHash: hashToken(rawVerifyToken),
    emailVerificationExpiresAt: new Date(Date.now() + TOKEN_EXPIRY_MS.EMAIL_VERIFICATION),
  });

  await Wishlist.create({ userId: user._id, productIds: [] });

  const verificationUrl = `${getClientUrl()}/verify-email?token=${rawVerifyToken}`;
  await sendVerificationEmail({ to: user.email, name: user.name, verificationUrl }).catch((err) => {
    console.error('[EMAIL] Failed to send verification email:', err.message);
  });

  const { accessToken, refreshToken } = await issueTokensAndPersist(user, userAgent);

  return { user: user.toJSON(), accessToken, refreshToken };
};

export const loginUser = async ({ email, password, allowedRoles = null, userAgent = '' }) => {
  const maxAttempts = Number(process.env.MAX_LOGIN_ATTEMPTS) || 5;
  const lockoutMinutes = Number(process.env.LOCKOUT_MINUTES) || 15;

  const user = await User.findOne({ email }).select(
    '+passwordHash +failedLoginAttempts +lockUntil +refreshTokens +tokenVersion'
  );

  if (!user) {
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  if (user.isLocked()) {
    const minutesLeft = Math.max(1, Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000));
    throw ApiError.tooManyRequests(
      `Account temporarily locked due to multiple failed attempts. Try again in ${minutesLeft} minute(s).`,
      'ACCOUNT_LOCKED'
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw ApiError.forbidden('You are not authorized to sign in through this portal', 'WRONG_PORTAL');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
    if (user.failedLoginAttempts >= maxAttempts) {
      user.lockUntil = new Date(Date.now() + lockoutMinutes * 60 * 1000);
      user.failedLoginAttempts = 0;
    }
    await user.save();
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  if (!user.isActive || user.isSuspended) {
    throw ApiError.forbidden(
      user.isSuspended
        ? 'Your account has been suspended. Please contact support.'
        : 'Your account is deactivated. Please contact support.',
      'ACCOUNT_DISABLED'
    );
  }

  user.failedLoginAttempts = 0;
  user.lockUntil = null;

  const { accessToken, refreshToken } = await issueTokensAndPersist(user, userAgent);
  return { user: user.toJSON(), accessToken, refreshToken };
};

export const rotateRefreshToken = async (rawRefreshToken, userAgent = '') => {
  if (!rawRefreshToken) {
    throw ApiError.unauthorized('Refresh token missing', 'REFRESH_MISSING');
  }

  let payload;
  try {
    payload = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token', 'REFRESH_INVALID');
  }

  const user = await User.findById(payload.sub).select('+refreshTokens +tokenVersion');
  if (!user || !user.isActive || user.isSuspended) {
    throw ApiError.unauthorized('Account unavailable', 'ACCOUNT_DISABLED');
  }

  if ((user.tokenVersion ?? 0) !== (payload.tv ?? 0)) {
    throw ApiError.unauthorized('Session has been revoked', 'SESSION_REVOKED');
  }

  const incomingHash = hashToken(rawRefreshToken);
  const existingIndex = (user.refreshTokens || []).findIndex(
    (entry) => entry.jti === payload.jti && entry.tokenHash === incomingHash
  );

  // Token reuse detection: revoke all sessions if a presented valid-signature token is not stored
  if (existingIndex === -1) {
    user.refreshTokens = [];
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    throw ApiError.unauthorized(
      'Refresh token reuse detected. Please log in again.',
      'REFRESH_REUSE'
    );
  }

  const stored = user.refreshTokens[existingIndex];
  if (stored.expiresAt.getTime() <= Date.now()) {
    user.refreshTokens.splice(existingIndex, 1);
    await user.save();
    throw ApiError.unauthorized('Refresh token expired', 'REFRESH_EXPIRED');
  }

  // Remove the used refresh token and issue a new pair
  user.refreshTokens.splice(existingIndex, 1);
  const { accessToken, refreshToken } = await issueTokensAndPersist(user, userAgent);

  return { user: user.toJSON(), accessToken, refreshToken };
};

export const logoutUser = async (rawRefreshToken) => {
  if (!rawRefreshToken) return;
  try {
    const payload = verifyRefreshToken(rawRefreshToken);
    const user = await User.findById(payload.sub).select('+refreshTokens');
    if (user) {
      user.refreshTokens = (user.refreshTokens || []).filter((entry) => entry.jti !== payload.jti);
      await user.save();
    }
  } catch {
    // Token already expired or invalid; still clear cookies in controller
  }
};

export const requestPasswordReset = async (email) => {
  const user = await User.findOne({ email }).select(
    '+passwordResetTokenHash +passwordResetExpiresAt'
  );

  // Always succeed silently to prevent email enumeration
  if (!user || !user.isActive || user.isSuspended) {
    return;
  }

  const rawResetToken = generateRandomToken(32);
  user.passwordResetTokenHash = hashToken(rawResetToken);
  user.passwordResetExpiresAt = new Date(Date.now() + TOKEN_EXPIRY_MS.PASSWORD_RESET);
  await user.save();

  const resetUrl = `${getClientUrl()}/reset-password?token=${rawResetToken}`;
  await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl }).catch((err) => {
    console.error('[EMAIL] Failed to send reset email:', err.message);
  });
};

export const resetPasswordWithToken = async ({ token, password }) => {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordHash +passwordResetTokenHash +passwordResetExpiresAt +refreshTokens +tokenVersion');

  if (!user) {
    throw ApiError.badRequest('Password reset token is invalid or has expired', null, 'INVALID_RESET_TOKEN');
  }

  user.passwordHash = await User.hashPassword(password);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  // Invalidate all existing sessions after password reset
  user.refreshTokens = [];
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
};

export const verifyEmailWithToken = async (token) => {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpiresAt: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpiresAt');

  if (!user) {
    throw ApiError.badRequest(
      'Email verification link is invalid or has expired',
      null,
      'INVALID_VERIFY_TOKEN'
    );
  }

  user.isVerified = true;
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpiresAt = null;
  await user.save();

  return user.toJSON();
};

export const resendVerificationEmail = async (userId) => {
  const user = await User.findById(userId).select(
    '+emailVerificationTokenHash +emailVerificationExpiresAt'
  );
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  if (user.isVerified) {
    throw ApiError.badRequest('Your email is already verified');
  }

  const rawVerifyToken = generateRandomToken(32);
  user.emailVerificationTokenHash = hashToken(rawVerifyToken);
  user.emailVerificationExpiresAt = new Date(Date.now() + TOKEN_EXPIRY_MS.EMAIL_VERIFICATION);
  await user.save();

  const verificationUrl = `${getClientUrl()}/verify-email?token=${rawVerifyToken}`;
  await sendVerificationEmail({ to: user.email, name: user.name, verificationUrl });
};

export const changeUserPassword = async ({ userId, currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+passwordHash +refreshTokens +tokenVersion');
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  const matches = await user.comparePassword(currentPassword);
  if (!matches) {
    throw ApiError.badRequest('Current password is incorrect', null, 'WRONG_PASSWORD');
  }

  user.passwordHash = await User.hashPassword(newPassword);
  user.refreshTokens = [];
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  return user;
};
