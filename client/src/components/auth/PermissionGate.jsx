import { useAuth } from '../../hooks/useAuth';

export const PermissionGate = ({ permission, anyOf = [], fallback = null, children }) => {
  const { hasPermission } = useAuth();

  if (permission && !hasPermission(permission)) {
    return fallback;
  }

  if (anyOf.length > 0 && !anyOf.some((p) => hasPermission(p))) {
    return fallback;
  }

  return children;
};
