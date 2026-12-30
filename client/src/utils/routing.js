import { ROLES } from './constants';

export const getDefaultDashboardPath = (role) => {
  switch (role) {
    case ROLES.SUPER_ADMIN:
      return '/super-admin/dashboard';
    case ROLES.ADMIN:
      return '/admin/dashboard';
    case ROLES.CUSTOMER:
    default:
      return '/account';
  }
};

export const canRoleAccessPath = (role, pathname = '') => {
  if (!pathname) return false;
  if (pathname.startsWith('/super-admin')) {
    return role === ROLES.SUPER_ADMIN;
  }
  if (pathname.startsWith('/admin')) {
    return role === ROLES.ADMIN || role === ROLES.SUPER_ADMIN;
  }
  if (pathname.startsWith('/account')) {
    return role === ROLES.CUSTOMER || role === ROLES.ADMIN || role === ROLES.SUPER_ADMIN;
  }
  return true;
};
