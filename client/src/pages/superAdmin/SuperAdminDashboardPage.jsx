import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Eye,
  FileText,
  FolderTree,
  Link2,
  MousePointerClick,
  Package,
  PackageCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { StatCard } from '../../components/dashboard/StatCard';
import { Spinner } from '../../components/common/Spinner';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { superAdminService } from '../../services/superAdminService';
import { formatDateTime } from '../../utils/format';
import { SUPER_ADMIN_NAV_ITEMS } from './navItems';

export const SuperAdminDashboardPage = () => {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['super-admin-overview'],
    queryFn: superAdminService.getOverview,
  });

  const overview = data?.data;
  const stats = overview?.stats || {};

  return (
    <DashboardLayout
      title="Super Admin Overview"
      subtitle="Real-time platform metrics, catalog summary, and recent activity"
      badgeLabel="Super Admin"
      navItems={SUPER_ADMIN_NAV_ITEMS}
      theme="super-admin"
    >
      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner size="lg" label="Loading overview..." />
        </div>
      ) : isError ? (
        <div className="card p-8 text-center">
          <p className="text-sm font-medium text-red-600">Failed to load dashboard metrics.</p>
          <button type="button" onClick={() => refetch()} className="btn-primary mt-4 py-2">
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Primary KPI Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard icon={Users} label="Customers" value={stats.totalCustomers ?? 0} tone="blue" />
            <StatCard icon={UserCheck} label="Admins" value={stats.totalAdmins ?? 0} tone="navy" />
            <StatCard icon={Package} label="Total Products" value={stats.totalProducts ?? 0} tone="blue" />
            <StatCard
              icon={PackageCheck}
              label="Published"
              value={stats.publishedProducts ?? 0}
              sublabel={`${stats.pendingProducts ?? 0} pending approval`}
              tone="green"
            />
            <StatCard icon={FileText} label="Draft Products" value={stats.draftProducts ?? 0} tone="amber" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard icon={FolderTree} label="Categories" value={stats.totalCategories ?? 0} tone="purple" />
            <StatCard icon={Link2} label="Affiliate Links" value={stats.totalAffiliateLinks ?? 0} tone="blue" />
            <StatCard
              icon={Eye}
              label="Product Views"
              value={stats.totalProductViews ?? 0}
              sublabel="Tracked page views"
              tone="navy"
            />
            <StatCard
              icon={MousePointerClick}
              label="Affiliate Clicks"
              value={stats.totalAffiliateClicks ?? 0}
              sublabel="Clicks are not sales"
              tone="green"
            />
          </div>

          {/* Performance Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-navy-900">Weekly Performance</h2>
                  <p className="text-xs text-slate-500">Product views &amp; affiliate clicks (last 7 days)</p>
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={overview?.weeklyPerformance || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line type="monotone" dataKey="views" name="Views" stroke="#0F172A" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="clicks" name="Affiliate Clicks" stroke="#2563EB" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <div className="mb-4">
                <h2 className="text-sm font-semibold text-navy-900">Monthly Performance</h2>
                <p className="text-xs text-slate-500">Last 6 months of platform engagement</p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overview?.monthlyPerformance || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="views" name="Views" fill="#0F172A" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="clicks" name="Affiliate Clicks" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Product Highlights Tables */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-4">
                <h2 className="text-sm font-semibold text-navy-900">Most Viewed Products</h2>
              </div>
              {(overview?.mostViewedProducts || []).length === 0 ? (
                <div className="p-5">
                  <EmptyState icon={Eye} title="No products yet" description="Seed or add products to see view rankings." />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Product</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Views</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {overview.mostViewedProducts.map((p) => (
                        <tr key={p._id} className="hover:bg-slate-50/70">
                          <td className="max-w-[240px] truncate px-5 py-3 font-medium text-navy-900">{p.title}</td>
                          <td className="px-5 py-3"><StatusBadge status={p.status} /></td>
                          <td className="px-5 py-3 text-right font-semibold text-slate-700">{p.viewCount ?? 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-4">
                <h2 className="text-sm font-semibold text-navy-900">Most Clicked Products</h2>
              </div>
              {(overview?.mostClickedProducts || []).length === 0 ? (
                <div className="p-5">
                  <EmptyState icon={MousePointerClick} title="No click data yet" description="Affiliate clicks will appear once links are clicked." />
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
                      {overview.mostClickedProducts.map((p) => (
                        <tr key={p._id} className="hover:bg-slate-50/70">
                          <td className="max-w-[240px] truncate px-5 py-3 font-medium text-navy-900">{p.title}</td>
                          <td className="px-5 py-3"><StatusBadge status={p.status} /></td>
                          <td className="px-5 py-3 text-right font-semibold text-brand-700">{p.clickCount ?? 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Recent Activity Feed */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-sm font-semibold text-navy-900">Recent Administrative Activity</h2>
              <Link to="/super-admin/activity-logs" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
                View all logs
              </Link>
            </div>
            {(overview?.recentActivities || []).length === 0 ? (
              <div className="p-5">
                <EmptyState icon={Activity} title="No activity logged yet" description="Administrative actions will be recorded here automatically." />
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {overview.recentActivities.map((log) => (
                  <li key={log._id} className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <p className="text-sm text-navy-900">{log.description}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {log.adminId?.name || 'System'} ·{' '}
                        <span className="font-mono text-[11px]">{log.action}</span>
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-slate-400">{formatDateTime(log.timestamp)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
