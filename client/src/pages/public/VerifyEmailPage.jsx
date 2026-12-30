import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../services/api';
import { Spinner } from '../../components/common/Spinner';

export const VerifyEmailPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState(token ? 'loading' : 'error');
  const [message, setMessage] = useState(
    token ? 'Verifying your email address...' : 'Verification token is missing.'
  );

  useEffect(() => {
    if (!token) return;
    let active = true;
    authService
      .verifyEmail(token)
      .then((res) => {
        if (!active) return;
        setStatus('success');
        setMessage(res.message || 'Email verified successfully!');
      })
      .catch((err) => {
        if (!active) return;
        setStatus('error');
        setMessage(getErrorMessage(err, 'Invalid or expired verification link.'));
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <AuthLayout title="Email Verification" subtitle="Confirming your account email address">
      <div className="py-4 text-center">
        {status === 'loading' && <Spinner size="md" label={message} />}
        {status === 'success' && (
          <div className="space-y-4">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <p className="text-sm font-medium text-emerald-800">{message}</p>
            <Link to="/login" className="btn-primary inline-flex">
              Continue to Sign In
            </Link>
          </div>
        )}
        {status === 'error' && (
          <div className="space-y-4">
            <AlertCircle className="mx-auto h-10 w-10 text-red-600" />
            <p className="text-sm font-medium text-red-700">{message}</p>
            <Link to="/" className="btn-secondary inline-flex">
              Back to Homepage
            </Link>
          </div>
        )}
      </div>
    </AuthLayout>
  );
};
