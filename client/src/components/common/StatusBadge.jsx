const STATUS_STYLES = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  INACTIVE: 'bg-slate-100 text-slate-600 border-slate-200',
  SUSPENDED: 'bg-red-50 text-red-700 border-red-200',
  PUBLISHED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
  PENDING_APPROVAL: 'bg-amber-50 text-amber-800 border-amber-200',
  REJECTED: 'bg-red-50 text-red-700 border-red-200',
  ARCHIVED: 'bg-slate-100 text-slate-500 border-slate-200',
  VERIFIED: 'bg-brand-50 text-brand-700 border-brand-200',
  UNVERIFIED: 'bg-amber-50 text-amber-700 border-amber-200',
  NEW: 'bg-blue-50 text-blue-700 border-blue-200',
  READ: 'bg-slate-100 text-slate-700 border-slate-200',
  REPLIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export const StatusBadge = ({ status, label }) => {
  const key = String(status || '').toUpperCase();
  const style = STATUS_STYLES[key] || 'bg-slate-100 text-slate-600 border-slate-200';
  const text = label || key.replace(/_/g, ' ');
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}>
      {text}
    </span>
  );
};
