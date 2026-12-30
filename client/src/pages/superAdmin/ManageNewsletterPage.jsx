import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Download, Mail, Search, Trash2, UserCheck, UserX } from 'lucide-react';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { StatCard } from '../../components/dashboard/StatCard';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { Spinner } from '../../components/common/Spinner';
import { StatusBadge } from '../../components/common/StatusBadge';
import { newsletterService } from '../../services/newsletterService';
import { getErrorMessage } from '../../services/api';
import { formatDateTime } from '../../utils/format';
import { SUPER_ADMIN_NAV_ITEMS } from './navItems';

export const ManageNewsletterPage = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('ALL');
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exporting, setExporting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['newsletter-subscribers', { page, status, search }],
    queryFn: () =>
      newsletterService.list({
        page,
        limit: 20,
        status,
        search: search.trim() || undefined,
      }),
  });

  const subscribers = data?.data?.subscribers || [];
  const stats = data?.data?.stats || {};
  const meta = data?.meta;

  const deleteMutation = useMutation({
    mutationFn: (id) => newsletterService.remove(id),
    onSuccess: () => {
      toast.success('Subscriber removed');
      queryClient.invalidateQueries({ queryKey: ['newsletter-subscribers'] });
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to remove subscriber')),
  });

  const handleExport = async () => {
    try {
      setExporting(true);
      await newsletterService.downloadCsv(status);
      toast.success('Subscribers exported to CSV');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Export failed'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <DashboardLayout
      title="Newsletter Subscribers"
      subtitle="Manage email deal-alert subscribers and export subscriber lists"
      badgeLabel="Super Admin"
      navItems={SUPER_ADMIN_NAV_ITEMS}
      theme="super-admin"
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard icon={Mail} label="Total Subscribers" value={stats.total ?? 0} tone="blue" />
          <StatCard icon={UserCheck} label="Active" value={stats.active ?? 0} tone="green" />
          <StatCard icon={UserX} label="Unsubscribed" value={stats.unsubscribed ?? 0} tone="amber" />
        </div>

        <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search email..."
                className="input-field py-2 pl-9 text-xs"
              />
            </div>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="input-field w-40 py-2 text-xs"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="UNSUBSCRIBED">Unsubscribed</option>
            </select>
          </div>

          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="btn-secondary py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>

        <div className="card overflow-hidden">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center">
              <Spinner size="md" label="Loading subscribers..." />
            </div>
          ) : subscribers.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Mail}
                title="No subscribers found"
                description="Emails submitted via the homepage newsletter box will appear here."
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Email</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Subscribed At</th>
                      <th className="px-5 py-3">Unsubscribed At</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {subscribers.map((sub) => (
                      <tr key={sub._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-medium text-navy-900">{sub.email}</td>
                        <td className="px-5 py-3">
                          <StatusBadge
                            status={sub.isActive ? 'ACTIVE' : 'INACTIVE'}
                            label={sub.isActive ? 'ACTIVE' : 'UNSUBSCRIBED'}
                          />
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">
                          {formatDateTime(sub.subscribedAt)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">
                          {sub.unsubscribedAt ? formatDateTime(sub.unsubscribedAt) : '—'}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(sub)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                            title="Remove subscriber"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination meta={meta} onPageChange={setPage} />
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        title="Remove Subscriber"
        message={`Remove ${deleteTarget?.email} from the newsletter list?`}
        confirmLabel="Remove"
        isLoading={deleteMutation.isPending}
      />
    </DashboardLayout>
  );
};
