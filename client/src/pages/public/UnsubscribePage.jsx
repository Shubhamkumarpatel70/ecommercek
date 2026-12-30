import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MailX, XCircle } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { Spinner } from '../../components/common/Spinner';
import { newsletterService } from '../../services/newsletterService';
import { getErrorMessage } from '../../services/api';

export const UnsubscribePage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState(token ? 'loading' : 'missing');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return;
    let active = true;

    newsletterService
      .unsubscribe(token)
      .then((res) => {
        if (!active) return;
        setStatus('success');
        setMessage(res?.message || 'You have been unsubscribed from the newsletter.');
      })
      .catch((err) => {
        if (!active) return;
        setStatus('error');
        setMessage(getErrorMessage(err, 'This unsubscribe link is invalid or has already expired.'));
      });

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="card p-8 sm:p-10">
          {status === 'loading' && (
            <div className="flex flex-col items-center gap-4 py-4">
              <Spinner size="lg" label="Updating your subscription preferences..." />
            </div>
          )}

          {status === 'success' && (
            <>
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
              <h1 className="mt-4 text-2xl font-bold text-navy-900">Unsubscribed</h1>
              <p className="mt-2 text-sm text-slate-600">{message}</p>
              <p className="mt-2 text-xs text-slate-500">
                You can resubscribe anytime from the homepage newsletter box.
              </p>
              <Link to="/" className="btn-primary mt-6 py-2.5">
                Return to Homepage
              </Link>
            </>
          )}

          {status === 'missing' && (
            <>
              <MailX className="mx-auto h-12 w-12 text-amber-500" />
              <h1 className="mt-4 text-2xl font-bold text-navy-900">Missing Token</h1>
              <p className="mt-2 text-sm text-slate-600">
                No unsubscribe token was provided. Please use the full unsubscribe link from your
                email.
              </p>
              <Link to="/" className="btn-secondary mt-6 py-2.5">
                Go Home
              </Link>
            </>
          )}

          {status === 'error' && (
            <>
              <XCircle className="mx-auto h-12 w-12 text-red-500" />
              <h1 className="mt-4 text-2xl font-bold text-navy-900">Unsubscribe Failed</h1>
              <p className="mt-2 text-sm text-slate-600">{message}</p>
              <div className="mt-6 flex justify-center gap-3">
                <Link to="/contact" className="btn-secondary py-2">
                  Contact Support
                </Link>
                <Link to="/" className="btn-primary py-2">
                  Go Home
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </PublicLayout>
  );
};
