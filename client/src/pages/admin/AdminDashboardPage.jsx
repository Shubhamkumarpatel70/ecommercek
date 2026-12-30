import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Clock,
  Eye,
  FileText,
  MousePointerClick,
  Package,
  PackageCheck,
  Plus,
} from 'lucide-react';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { StatCard } from '../../components/dashboard/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { Spinner } from '../../components/common/Spinner';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../hooks/useAuth';
import { formatDate } from '../../utils/format';
import { PERMISSIONS } from '../../utils/constants';
import { ADMIN_NAV_ITEMS } from './navItems';

export const AdminDashboardPage = () => {
  const { user, hasPermission } = useAuth();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: adminService.getOverview,
  });

  const stats = data?.data?.stats || {};
  const mostClicked = data?.data?.mostClickedProducts || [];
  const recentlyAdded = data?.data?.recentlyAddedProducts || [];

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle={`Welcome back, ${user?.name || 'Admin'} — ${data?.data?.scope === 'ALL' ? 'Full catalog view' : 'Your products view'}`}
      badgeLabel="Administrator"
      navItems={ADMIN_NAV_ITEMS}
      theme="admin"
    >
      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner size="lg" label="Loading dashboard..." />
        </div>
      ) : isError ? (
        <div className="card p-8 text-center">
          <p className="text-sm text-red-600">Failed to load admin metrics.</p>
          <button type="button" onClick={() => refetch()} className="btn-primary mt-4 py-2">
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard icon={Package} label="Total Products" value={stats.totalProducts ?? 0} tone="blue" />
            <StatCard icon={PackageCheck} label="Published" value={stats.publishedProducts ?? 0} tone="green" />
            <StatCard icon={FileText} label="Drafts" value={stats.draftProducts ?? 0} tone="navy" />
            <StatCard icon={Clock} label="Pending Approval" value={stats.pendingProducts ?? 0} tone="amber" />
            <StatCard icon={Eye} label="Total Views" value={stats.totalViews ?? 0} tone="purple" />
            <StatCard
              icon={MousePointerClick}
              label="Affiliate Clicks"
              value={stats.totalClicks ?? 0}
              sublabel="Clicks are not sales"
              tone="green"
            />
          </div>

          <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <h2 className="text-sm font-semibold text-navy-900">Your Granted Permissions</h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(user?.permissions || []).length === 0 ? (
                  <span className="text-xs text-amber-700">No permissions assigned yet.</span>
                ) : (
                  user.permissions.map((perm) => (
                    <span
                      key={perm}
                      className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700"
                    >
                      {perm}
                    </span>
                  ))
                )}
              </div>
            </div>
            {hasPermission(PERMISSIONS.PRODUCTS_CREATE) && (
              <Link to="/admin/products/create" className="btn-primary py-2">
                <Plus className="h-4 w-4" />
                Add Product
              </Link>
            )}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-4">
                <h2 className="text-sm font-semibold text-navy-900">Most Clicked Products</h2>
              </div>
              {mostClicked.length === 0 ? (
                <div className="p-5">
                  <EmptyState icon={MousePointerClick} title="No click data yet" description="Clicks will appear once shoppers use your affiliate links." />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Product</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Clicks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {mostClicked.map((p) => (
                        <tr key={p._id} className="hover:bg-slate-50/70">
                          <td className="max-w-[220px] truncate px-5 py-3 font-medium text-navy-900">{p.title}</td>
                          <td className="px-5 py-3"><StatusBadge status={p.status} /></td>
                          <td className="px-5 py-3 text-right font-semibold text-brand-700">{p.clickCount ?? 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <h2 className="text-sm font-semibold text-navy-900">Recently Added Products</h2>
                <Link to="/admin/products" className="text-xs font-semibold text-brand-600 hover:underline">
                  View all
                </Link>
              </div>
              {recentlyAdded.length === 0 ? (
                <div className="p-5">
                  <EmptyState icon={Package} title="No products yet" description="Add your first product to get started." />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Product</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Added</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentlyAdded.map((p) => (
                        <tr key={p._id} className="hover:bg-slate-50/70">
                          <td className="max-w-[220px] truncate px-5 py-3 font-medium text-navy-900">{p.title}</td>
                          <td className="px-5 py-3"><StatusBadge status={p.status} /></td>
                          <td className="px-5 py-3 text-right text-xs text-slate-500">{formatDate(p.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
