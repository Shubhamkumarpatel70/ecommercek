import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { FullPageLoader } from '../common/Spinner';
import { getDefaultDashboardPath } from '../../utils/routing';

export const GuestOnlyRoute = ({ children }) => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <FullPageLoader label="Loading..." />;
  }

  if (isAuthenticated) {
    return <Navigate to={getDefaultDashboardPath(user?.role)} replace />;
  }

  return children ? children : <Outlet />;
};
