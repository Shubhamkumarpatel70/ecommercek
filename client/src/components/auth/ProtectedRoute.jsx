import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { FullPageLoader } from '../common/Spinner';
import { ROLES } from '../../utils/constants';

const defaultLoginPathForRoles = (allowedRoles = []) => {
  if (allowedRoles.length === 1 && allowedRoles[0] === ROLES.SUPER_ADMIN) {
    return '/super-admin/login';
  }
  if (
    allowedRoles.length > 0 &&
    allowedRoles.every((r) => r === ROLES.ADMIN || r === ROLES.SUPER_ADMIN)
  ) {
    return '/admin/login';
  }
  return '/login';
};

export const ProtectedRoute = ({
  allowedRoles = [],
  requiredPermissions = [],
  anyPermissions = [],
  redirectTo = null,
  children,
}) => {
  const { user, isAuthenticated, isLoading, hasPermission } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <FullPageLoader label="Checking session..." />;
  }

  if (!isAuthenticated) {
    const loginPath = redirectTo || defaultLoginPathForRoles(allowedRoles);
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" state={{ from: location }} replace />;
  }

  if (requiredPermissions.length > 0) {
    const hasAll = requiredPermissions.every((perm) => hasPermission(perm));
    if (!hasAll) {
      return <Navigate to="/unauthorized" state={{ from: location, missingPermissions: requiredPermissions }} replace />;
    }
  }

  if (anyPermissions.length > 0) {
    const hasAny = anyPermissions.some((perm) => hasPermission(perm));
    if (!hasAny) {
      return <Navigate to="/unauthorized" state={{ from: location }} replace />;
    }
  }

  return children ? children : <Outlet />;
};
