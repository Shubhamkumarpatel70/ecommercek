import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './authCtx';
import { setAuthFailureHandler } from '../services/api';
import { authService } from '../services/authService';
import { ROLES } from '../utils/constants';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearAuth = useCallback(() => {
    setUser(null);
  }, []);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const response = await authService.me();
      setUser(response.data?.user || null);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    setAuthFailureHandler(clearAuth);
    fetchCurrentUser();
    return () => setAuthFailureHandler(null);
  }, [clearAuth, fetchCurrentUser]);

  const register = useCallback(async (payload) => {
    const res = await authService.register(payload);
    setUser(res.data?.user || null);
    return res;
  }, []);

  const login = useCallback(async (payload) => {
    const res = await authService.login(payload);
    setUser(res.data?.user || null);
    return res;
  }, []);

  const adminLogin = useCallback(async (payload) => {
    const res = await authService.adminLogin(payload);
    setUser(res.data?.user || null);
    return res;
  }, []);

  const superAdminLogin = useCallback(async (payload) => {
    const res = await authService.superAdminLogin(payload);
    setUser(res.data?.user || null);
    return res;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const hasPermission = useCallback(
    (permission) => {
      if (!user) return false;
      if (user.role === ROLES.SUPER_ADMIN) return true;
      if (user.role !== ROLES.ADMIN) return false;
      return Array.isArray(user.permissions) && user.permissions.includes(permission);
    },
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      register,
      login,
      adminLogin,
      superAdminLogin,
      logout,
      refreshUser: fetchCurrentUser,
      setUser,
      hasPermission,
    }),
    [user, isLoading, register, login, adminLogin, superAdminLogin, logout, fetchCurrentUser, hasPermission]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
