import { Loader2 } from 'lucide-react';

export const Spinner = ({ size = 'md', label = '' }) => {
  const sizes = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-10 w-10',
  };

  return (
    <div className="inline-flex items-center gap-2 text-brand-600" role="status" aria-live="polite">
      <Loader2 className={`${sizes[size] || sizes.md} animate-spin`} />
      {label && <span className="text-sm font-medium text-slate-600">{label}</span>}
    </div>
  );
};

export const FullPageLoader = ({ label = 'Loading...' }) => (
  <div className="flex min-h-screen items-center justify-center bg-slate-50">
    <Spinner size="lg" label={label} />
  </div>
);
