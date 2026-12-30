import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, Search } from 'lucide-react';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { Pagination } from '../../components/common/Pagination';
import { EmptyState } from '../../components/common/EmptyState';
import { Spinner } from '../../components/common/Spinner';
import { superAdminService } from '../../services/superAdminService';
import { formatDateTime } from '../../utils/format';
import { SUPER_ADMIN_NAV_ITEMS } from './navItems';

export const ActivityLogsPage = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('ALL');
  const [entityType, setEntityType] = useState('ALL');

  const { data, isLoading } = useQuery({
    queryKey: ['super-admin-activity-logs', { page, search, action, entityType }],
    queryFn: () =>
      superAdminService.listActivityLogs({
        page,
        limit: 20,
        search: search.trim() || undefined,
        action,
        entityType,
      }),
  });

  const logs = data?.data?.logs || [];
  const availableActions = data?.data?.availableActions || [];
  const meta = data?.meta;

  return (
    <DashboardLayout
      title="Activity Logs"
      subtitle="Complete audit trail of administrative actions across the platform"
      badgeLabel="Super Admin"
      navItems={SUPER_ADMIN_NAV_ITEMS}
      theme="super-admin"
    >
      <div className="space-y-4">
        <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search description or action..."
              className="input-field py-2 pl-9"
            />
          </div>
          <select
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
            className="input-field w-full py-2 sm:w-56"
          >
            <option value="ALL">All actions</option>
            {availableActions.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <select
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              setPage(1);
            }}
            className="input-field w-full py-2 sm:w-44"
          >
            <option value="ALL">All entities</option>
            <option value="USER">USER</option>
            <option value="PRODUCT">PRODUCT</option>
            <option value="CATEGORY">CATEGORY</option>
            <option value="BRAND">BRAND</option>
            <option value="BANNER">BANNER</option>
            <option value="MESSAGE">MESSAGE</option>
            <option value="NEWSLETTER">NEWSLETTER</option>
            <option value="SETTINGS">SETTINGS</option>
          </select>
        </div>

        <div className="card overflow-hidden">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center">
              <Spinner size="md" label="Loading activity logs..." />
            </div>
          ) : logs.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Activity}
                title="No matching activity logs"
                description="Administrative actions will be logged here automatically."
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Timestamp</th>
                      <th className="px-5 py-3">Actor</th>
                      <th className="px-5 py-3">Action</th>
                      <th className="px-5 py-3">Entity</th>
                      <th className="px-5 py-3">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {logs.map((log) => (
                      <tr key={log._id} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">
                          {formatDateTime(log.timestamp)}
                        </td>
                        <td className="px-5 py-3">
                          <p className="text-xs font-semibold text-navy-900">
                            {log.adminId?.name || 'System'}
                          </p>
                          <p className="text-[11px] text-slate-500">{log.adminRole}</p>
                        </td>
                        <td className="px-5 py-3">
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-xs font-medium text-slate-600">
                          {log.entityType}
                        </td>
                        <td className="max-w-md px-5 py-3 text-xs text-slate-700">
                          {log.description}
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
    </DashboardLayout>
  );
};
