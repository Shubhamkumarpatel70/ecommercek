import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { AuthLayout } from '../../layouts/AuthLayout';
import { resetPasswordFormSchema } from '../../utils/validators';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../services/api';
import { Spinner } from '../../components/common/Spinner';

export const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async ({ password }) => {
    try {
      await authService.resetPassword({ token, password });
      toast.success('Password reset successfully. Please sign in.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong password to protect your account"
      footer={
        <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Return to sign in
        </Link>
      }
    >
      {!token ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Missing or invalid password reset token. Please request a new reset link from the{' '}
          <Link to="/forgot-password" className="font-semibold underline">
            forgot password
          </Link>{' '}
          page.
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="password" className="label-text">
              New password
            </label>
            <input
              id="password"
              type="password"
              className="input-field"
              placeholder="Min 8 chars, upper, lower & number"
              {...register('password')}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="confirmPassword" className="label-text">
              Confirm new password
            </label>
            <input
              id="confirmPassword"
              type="password"
              className="input-field"
              placeholder="Repeat your new password"
              {...register('confirmPassword')}
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-red-600">{errors.confirmPassword.message}</p>
            )}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            {isSubmitting ? <Spinner size="sm" /> : 'Reset password'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
};
