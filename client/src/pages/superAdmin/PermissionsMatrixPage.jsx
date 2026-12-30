import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { superAdminService } from '../../services/superAdminService';
import { getErrorMessage } from '../../services/api';
import { getUserStatus } from '../../utils/format';
import { SUPER_ADMIN_NAV_ITEMS } from './navItems';

export const PermissionsMatrixPage = () => {
  const queryClient = useQueryClient();
  const [draftPerms, setDraftPerms] = useState({});
  const [savingId, setSavingId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['super-admin-admins', { page: 1, limit: 100 }],
    queryFn: () => superAdminService.listAdmins({ page: 1, limit: 100 }),
  });

  const admins = data?.data?.admins || [];
  const catalog = data?.data?.permissionCatalog || [];

  useEffect(() => {
    if (!data?.data?.admins) return;
    const map = {};
    data.data.admins.forEach((a) => {
      map[a._id] = [...(a.permissions || [])];
    });
    setDraftPerms(map);
  }, [data]);

  const updatePermsMutation = useMutation({
    mutationFn: ({ id, permissions }) => superAdminService.updateAdminPermissions(id, permissions),
    onMutate: ({ id }) => setSavingId(id),
    onSettled: () => setSavingId(null),
    onSuccess: () => {
      toast.success('Permissions updated and enforced immediately');
      queryClient.invalidateQueries({ queryKey: ['super-admin-admins'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const toggle = (adminId, permKey) => {
    setDraftPerms((prev) => {
      const current = prev[adminId] || [];
      const next = current.includes(permKey)
        ? current.filter((p) => p !== permKey)
        : [...current, permKey];
      return { ...prev, [adminId]: next };
    });
  };

  return (
    <DashboardLayout
      title="Permissions Matrix"
      subtitle="Assign or revoke granular backend permissions for each administrator"
      badgeLabel="Super Admin"
      navItems={SUPER_ADMIN_NAV_ITEMS}
      theme="super-admin"
    >
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <Spinner size="md" label="Loading permissions..." />
          </div>
        ) : admins.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Shield}
              title="No administrators to configure"
              description="Add an administrator account first from the Administrators page."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="sticky left-0 z-10 min-w-[200px] bg-slate-50 px-4 py-3">Administrator</th>
                  {catalog.map((perm) => (
                    <th key={perm.key} className="min-w-[110px] px-3 py-3 text-center">
                      <span className="block font-semibold text-slate-700">{perm.label}</span>
                      <span className="block font-mono text-[10px] lowercase text-slate-400">
                        {perm.key}
                      </span>
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right">Save</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {admins.map((admin) => {
                  const selected = draftPerms[admin._id] || [];
                  const isDirty =
                    selected.length !== (admin.permissions || []).length ||
                    selected.some((p) => !(admin.permissions || []).includes(p));

                  return (
                    <tr key={admin._id} className="hover:bg-slate-50/70">
                      <td className="sticky left-0 z-10 bg-white px-4 py-3">
                        <p className="font-semibold text-navy-900">{admin.name}</p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="truncate text-[11px] text-slate-500">{admin.email}</span>
                          <StatusBadge status={getUserStatus(admin)} />
                        </div>
                      </td>
                      {catalog.map((perm) => (
                        <td key={perm.key} className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={selected.includes(perm.key)}
                            onChange={() => toggle(admin._id, perm.key)}
                            aria-label={`${admin.name} - ${perm.label}`}
                            className="h-4 w-4 cursor-pointer rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                          />
                        </td>
                      ))}
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={!isDirty || savingId === admin._id}
                          onClick={() =>
                            updatePermsMutation.mutate({ id: admin._id, permissions: selected })
                          }
                          className="btn-primary px-3 py-1.5 text-xs"
                        >
                          {savingId === admin._id ? (
                            <Spinner size="sm" />
                          ) : (
                            <>
                              <Save className="h-3.5 w-3.5" />
                              Save
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
