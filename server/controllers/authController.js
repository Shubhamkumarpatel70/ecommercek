import { COOKIE_NAMES, ROLES } from '../config/constants.js';
import { User } from '../models/User.js';
import * as authService from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { clearAuthCookies, setAuthCookies } from '../utils/token.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const userAgent = req.headers['user-agent'] || '';
  const { user, accessToken, refreshToken } = await authService.registerCustomer({
    name,
    email,
    password,
    userAgent,
  });

  setAuthCookies(res, accessToken, refreshToken);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account created successfully. Please check your email to verify your account.',
    data: { user },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const userAgent = req.headers['user-agent'] || '';
  const { user, accessToken, refreshToken } = await authService.loginUser({
    email,
    password,
    allowedRoles: [ROLES.CUSTOMER],
    userAgent,
  });

  setAuthCookies(res, accessToken, refreshToken);
  return sendSuccess(res, {
    message: 'Login successful',
    data: { user },
  });
});

export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const userAgent = req.headers['user-agent'] || '';
  const { user, accessToken, refreshToken } = await authService.loginUser({
    email,
    password,
    allowedRoles: [ROLES.ADMIN, ROLES.SUPER_ADMIN],
    userAgent,
  });

  setAuthCookies(res, accessToken, refreshToken);
  return sendSuccess(res, {
    message: 'Admin login successful',
    data: { user },
  });
});

export const superAdminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const userAgent = req.headers['user-agent'] || '';
  const { user, accessToken, refreshToken } = await authService.loginUser({
    email,
    password,
    allowedRoles: [ROLES.SUPER_ADMIN],
    userAgent,
  });

  setAuthCookies(res, accessToken, refreshToken);
  return sendSuccess(res, {
    message: 'Super Admin login successful',
    data: { user },
  });
});

export const refreshSession = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN];
  const userAgent = req.headers['user-agent'] || '';
  const { user, accessToken, refreshToken } = await authService.rotateRefreshToken(
    rawToken,
    userAgent
  );

  setAuthCookies(res, accessToken, refreshToken);
  return sendSuccess(res, {
    message: 'Session refreshed successfully',
    data: { user },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN];
  await authService.logoutUser(rawToken);
  clearAuthCookies(res);
  return sendSuccess(res, { message: 'Logged out successfully' });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Current user fetched',
    data: { user: req.user.toJSON() },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, bio } = req.body;
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (phone !== undefined) updates.phone = phone;
  if (bio !== undefined) updates.bio = bio;

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  return sendSuccess(res, {
    message: 'Profile updated successfully',
    data: { user: user.toJSON() },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await authService.changeUserPassword({
    userId: req.user._id,
    currentPassword,
    newPassword,
  });
  clearAuthCookies(res);
  return sendSuccess(res, {
    message: 'Password changed successfully. Please log in again.',
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.requestPasswordReset(req.body.email);
  return sendSuccess(res, {
    message: 'If an account exists for that email, a password reset link has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPasswordWithToken(req.body);
  clearAuthCookies(res);
  return sendSuccess(res, {
    message: 'Password reset successful. Please log in with your new password.',
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await authService.verifyEmailWithToken(req.body.token);
  return sendSuccess(res, {
    message: 'Email verified successfully',
    data: { user },
  });
});

export const resendVerification = asyncHandler(async (req, res) => {
  await authService.resendVerificationEmail(req.user._id);
  return sendSuccess(res, {
    message: 'Verification email sent successfully',
  });
});
