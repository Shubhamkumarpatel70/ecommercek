import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AuthLayout } from '../../layouts/AuthLayout';
import { useAuth } from '../../hooks/useAuth';
import { loginFormSchema } from '../../utils/validators';
import { getErrorMessage } from '../../services/api';
import { canRoleAccessPath, getDefaultDashboardPath } from '../../utils/routing';
import { Spinner } from '../../components/common/Spinner';

export const LoginPage = ({ portal = 'customer' }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, adminLogin, superAdminLogin } = useAuth();

  const portalConfig = {
    customer: {
      title: 'Welcome back',
      subtitle: 'Sign in to access your wishlist and saved products',
      submit: login,
      showRegister: true,
    },
    admin: {
      title: 'Admin Sign In',
      subtitle: 'Authorized store administrators only',
      submit: adminLogin,
      showRegister: false,
    },
    'super-admin': {
      title: 'Super Admin Sign In',
      subtitle: 'Platform control panel authentication',
      submit: superAdminLogin,
      showRegister: false,
    },
  }[portal];

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    try {
      const res = await portalConfig.submit(values);
      const signedInUser = res?.data?.user;
      const fromPath = location.state?.from?.pathname;
      const target =
        fromPath && canRoleAccessPath(signedInUser?.role, fromPath)
          ? fromPath
          : getDefaultDashboardPath(signedInUser?.role);
      toast.success('Signed in successfully');
      navigate(target, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to sign in'));
    }
  };

  return (
    <AuthLayout
      title={portalConfig.title}
      subtitle={portalConfig.subtitle}
      footer={
        portalConfig.showRegister ? (
          <>
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
              Create one
            </Link>
          </>
        ) : (
          <span className="text-xs text-slate-500">
            Protected administrative portal. Unauthorized attempts are logged.
          </span>
        )
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="email" className="label-text">
            Email address
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className="input-field"
            placeholder="you@example.com"
            {...register('email')}
          />
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="text-sm font-medium text-slate-700">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              Forgot password?
            </Link>
          </div>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className="input-field"
            placeholder="Enter your password"
            {...register('password')}
          />
          {errors.password && (
            <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
          )}
        </div>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? <Spinner size="sm" /> : 'Sign in'}
        </button>
      </form>
    </AuthLayout>
  );
};
