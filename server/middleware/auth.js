import { COOKIE_NAMES, ROLES } from '../config/constants.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/token.js';

const extractAccessToken = (req) => {
  if (req.cookies?.[COOKIE_NAMES.ACCESS_TOKEN]) {
    return req.cookies[COOKIE_NAMES.ACCESS_TOKEN];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
};

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractAccessToken(req);
  if (!token) {
    throw ApiError.unauthorized('Please log in to continue', 'AUTH_REQUIRED');
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw ApiError.unauthorized('Session expired. Please refresh your session.', 'TOKEN_EXPIRED');
    }
    throw ApiError.unauthorized('Invalid authentication token', 'INVALID_TOKEN');
  }

  const user = await User.findById(payload.sub).select('+tokenVersion');
  if (!user) {
    throw ApiError.unauthorized('User account no longer exists', 'USER_NOT_FOUND');
  }
  if (!user.isActive || user.isSuspended) {
    throw ApiError.forbidden('Your account is inactive or suspended', 'ACCOUNT_DISABLED');
  }
  if ((user.tokenVersion ?? 0) !== (payload.tv ?? 0)) {
    throw ApiError.unauthorized('Session has been revoked. Please log in again.', 'SESSION_REVOKED');
  }

  req.user = user;
  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractAccessToken(req);
  if (!token) return next();

  try {
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub).select('+tokenVersion');
    if (
      user &&
      user.isActive &&
      !user.isSuspended &&
      (user.tokenVersion ?? 0) === (payload.tv ?? 0)
    ) {
      req.user = user;
    }
  } catch {
    // Ignore invalid/expired token for optional auth routes
  }
  next();
});

export const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(ApiError.unauthorized('Authentication required', 'AUTH_REQUIRED'));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(
      ApiError.forbidden('You do not have permission to access this resource', 'ROLE_DENIED')
    );
  }
  return next();
};

export const requirePermissions = (...requiredPermissions) => (req, _res, next) => {
  if (!req.user) {
    return next(ApiError.unauthorized('Authentication required', 'AUTH_REQUIRED'));
  }
  if (req.user.role === ROLES.SUPER_ADMIN) {
    return next();
  }
  if (req.user.role !== ROLES.ADMIN) {
    return next(ApiError.forbidden('Administrative privileges required', 'ROLE_DENIED'));
  }
  const missing = requiredPermissions.filter((perm) => !req.user.hasPermission(perm));
  if (missing.length > 0) {
    return next(
      ApiError.forbidden(
        'You do not have the required permission for this action',
        'PERMISSION_DENIED'
      )
    );
  }
  return next();
};

export const requireAnyPermission = (...permissions) => (req, _res, next) => {
  if (!req.user) {
    return next(ApiError.unauthorized('Authentication required', 'AUTH_REQUIRED'));
  }
  if (req.user.role === ROLES.SUPER_ADMIN) {
    return next();
  }
  if (req.user.role !== ROLES.ADMIN) {
    return next(ApiError.forbidden('Administrative privileges required', 'ROLE_DENIED'));
  }
  const hasOne = permissions.some((perm) => req.user.hasPermission(perm));
  if (!hasOne) {
    return next(
      ApiError.forbidden(
        'You do not have any of the required permissions for this action',
        'PERMISSION_DENIED'
      )
    );
  }
  return next();
};
