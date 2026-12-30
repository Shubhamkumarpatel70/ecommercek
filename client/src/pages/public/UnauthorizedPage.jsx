import { Link, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Home } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getDefaultDashboardPath } from '../../utils/routing';

export const UnauthorizedPage = () => {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const missingPermissions = location.state?.missingPermissions || [];

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="card w-full max-w-md p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-wider text-red-600">Error 403</p>
        <h1 className="mt-1 text-2xl font-bold text-navy-900">Access Denied</h1>
        <p className="mt-2 text-sm text-slate-600">
          You don&apos;t have the required role or permission to view this page.
        </p>

        {missingPermissions.length > 0 && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Missing permission(s): {missingPermissions.join(', ')}
          </div>
        )}

        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/" className="btn-secondary">
            <Home className="h-4 w-4" />
            Homepage
          </Link>
          {isAuthenticated ? (
            <Link to={getDefaultDashboardPath(user?.role)} className="btn-primary">
              <ArrowLeft className="h-4 w-4" />
              My Dashboard
            </Link>
          ) : (
            <Link to="/login" className="btn-primary">
              Sign In
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
