import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Ban,
  CheckCircle2,
  KeyRound,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Pagination } from '../../components/common/Pagination';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { Spinner } from '../../components/common/Spinner';
import { superAdminService } from '../../services/superAdminService';
import { getErrorMessage } from '../../services/api';
import { formatDate, formatDateTime, getUserStatus } from '../../utils/format';
import { SUPER_ADMIN_NAV_ITEMS } from './navItems';

const initialForm = {
  name: '',
  email: '',
  password: '',
  phone: '',
  bio: '',
  permissions: [],
};

export const ManageAdminsPage = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [createOpen, setCreateOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [inspectAdminId, setInspectAdminId] = useState(null);
  const [form, setForm] = useState(initialForm);

  const { data, isLoading } = useQuery({
    queryKey: ['super-admin-admins', { page, search, status: statusFilter }],
    queryFn: () =>
      superAdminService.listAdmins({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: statusFilter,
      }),
  });

  const { data: inspectedData, isLoading: inspectLoading } = useQuery({
    queryKey: ['super-admin-admin-detail', inspectAdminId],
    queryFn: () => superAdminService.getAdminById(inspectAdminId),
    enabled: Boolean(inspectAdminId),
  });

  const admins = data?.data?.admins || [];
  const catalog = data?.data?.permissionCatalog || [];
  const meta = data?.meta;

  const invalidateAdmins = () => {
    queryClient.invalidateQueries({ queryKey: ['super-admin-admins'] });
    queryClient.invalidateQueries({ queryKey: ['super-admin-overview'] });
  };

  const createMutation = useMutation({
    mutationFn: superAdminService.createAdmin,
    onSuccess: () => {
      toast.success('Administrator created successfully');
      setCreateOpen(false);
      setForm(initialForm);
      invalidateAdmins();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => superAdminService.updateAdmin(id, payload),
    onSuccess: () => {
      toast.success('Administrator updated successfully');
      setEditingAdmin(null);
      setForm(initialForm);
      invalidateAdmins();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status, reason }) => superAdminService.updateAdminStatus(id, { status, reason }),
    onSuccess: (res) => {
      toast.success(res.message || 'Status updated');
      invalidateAdmins();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const resetPwdMutation = useMutation({
    mutationFn: ({ id, password }) => superAdminService.resetAdminPassword(id, password),
    onSuccess: (res) => {
      toast.success(res.message || 'Password reset');
      setResetTarget(null);
      setNewPassword('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: superAdminService.deleteAdmin,
    onSuccess: () => {
      toast.success('Administrator deleted');
      setDeleteTarget(null);
      invalidateAdmins();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const togglePermission = (permKey) => {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(permKey)
        ? prev.permissions.filter((p) => p !== permKey)
        : [...prev.permissions, permKey],
    }));
  };

  const openEditModal = (admin) => {
    setEditingAdmin(admin);
    setForm({
      name: admin.name || '',
      email: admin.email || '',
      password: '',
      phone: admin.phone || '',
      bio: admin.bio || '',
      permissions: [...(admin.permissions || [])],
    });
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate(form);
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!editingAdmin) return;
    const { name, email, phone, bio, permissions } = form;
    updateMutation.mutate({
      id: editingAdmin._id,
      payload: { name, email, phone, bio, permissions },
    });
  };

  const groupedCatalog = catalog.reduce((acc, item) => {
    if (!acc[item.group]) acc[item.group] = [];
    acc[item.group].push(item);
    return acc;
  }, {});

  const renderPermissionCheckboxes = () => (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-navy-900">
          Permissions ({form.permissions.length} selected)
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setForm((prev) => ({ ...prev, permissions: catalog.map((c) => c.key) }))}
            className="text-xs font-medium text-brand-600 hover:underline"
          >
            Select all
          </button>
          <button
            type="button"
            onClick={() => setForm((prev) => ({ ...prev, permissions: [] }))}
            className="text-xs font-medium text-slate-500 hover:underline"
          >
            Clear
          </button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(groupedCatalog).map(([group, perms]) => (
          <div key={group} className="rounded-lg border border-slate-200 bg-white p-2.5">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {group}
            </p>
            <div className="space-y-1.5">
              {perms.map((perm) => (
                <label key={perm.key} className="flex cursor-pointer items-start gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={form.permissions.includes(perm.key)}
                    onChange={() => togglePermission(perm.key)}
                    className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>
                    <span className="font-medium text-slate-800">{perm.label}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <DashboardLayout
      title="Administrator Management"
      subtitle="Create, edit, assign permissions, suspend, or remove administrator accounts"
      badgeLabel="Super Admin"
      navItems={SUPER_ADMIN_NAV_ITEMS}
      theme="super-admin"
    >
      <div className="space-y-4">
        {/* Toolbar */}
        <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search admins by name or email..."
                className="input-field py-2 pl-9"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="input-field w-full py-2 sm:w-44"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => {
              setForm(initialForm);
              setCreateOpen(true);
            }}
            className="btn-primary py-2"
          >
            <Plus className="h-4 w-4" />
            Add Administrator
          </button>
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center">
              <Spinner size="md" label="Loading administrators..." />
            </div>
          ) : admins.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={UserCheck}
                title="No administrators found"
                description="Create an administrator account and assign specific permissions."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setForm(initialForm);
                      setCreateOpen(true);
                    }}
                    className="btn-primary py-2"
                  >
                    <Plus className="h-4 w-4" />
                    Add Administrator
                  </button>
                }
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Administrator</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Permissions</th>
                      <th className="px-5 py-3">Created</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {admins.map((admin) => {
                      const status = getUserStatus(admin);
                      return (
                        <tr key={admin._id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-navy-900">{admin.name}</p>
                            <p className="text-xs text-slate-500">{admin.email}</p>
                          </td>
                          <td className="px-5 py-3.5">
                            <StatusBadge status={status} />
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="inline-flex items-center rounded-md border border-brand-200 bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                              {admin.permissions?.length || 0} granted
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-500">
                            {formatDate(admin.createdAt)}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setInspectAdminId(admin._id)}
                                title="View activity logs"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900"
                              >
                                <Activity className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(admin)}
                                title="Edit admin & permissions"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-600"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setResetTarget(admin);
                                  setNewPassword('');
                                }}
                                title="Reset password"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-600"
                              >
                                <KeyRound className="h-4 w-4" />
                              </button>
                              {status === 'ACTIVE' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      statusMutation.mutate({
                                        id: admin._id,
                                        status: 'INACTIVE',
                                      })
                                    }
                                    title="Deactivate account"
                                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-800"
                                  >
                                    <UserX className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      statusMutation.mutate({
                                        id: admin._id,
                                        status: 'SUSPENDED',
                                        reason: 'Suspended by Super Admin',
                                      })
                                    }
                                    title="Suspend account"
                                    className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                  >
                                    <Ban className="h-4 w-4" />
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    statusMutation.mutate({
                                      id: admin._id,
                                      status: 'ACTIVE',
                                    })
                                  }
                                  title="Activate account"
                                  className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                                >
                                  <CheckCircle2 className="h-4 w-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(admin)}
                                title="Delete administrator"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination meta={meta} onPageChange={setPage} />
            </>
          )}
        </div>
      </div>

      {/* Create Admin Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Administrator"
        subtitle="Only Super Admins can create administrator accounts"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Full Name</label>
              <input
                required
                className="input-field"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Jane Doe"
              />
            </div>
            <div>
              <label className="label-text">Email Address</label>
              <input
                required
                type="email"
                className="input-field"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="admin@example.com"
              />
            </div>
            <div>
              <label className="label-text">Temporary Password</label>
              <input
                required
                type="password"
                className="input-field"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 8 chars, upper, lower, number"
              />
            </div>
            <div>
              <label className="label-text">Phone (optional)</label>
              <input
                className="input-field"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 ..."
              />
            </div>
          </div>
          {renderPermissionCheckboxes()}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary py-2">
              Cancel
            </button>
            <button type="submit" disabled={createMutation.isPending} className="btn-primary py-2">
              {createMutation.isPending ? <Spinner size="sm" /> : 'Create Admin'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Admin Modal */}
      <Modal
        isOpen={Boolean(editingAdmin)}
        onClose={() => setEditingAdmin(null)}
        title="Edit Administrator"
        subtitle={editingAdmin?.email}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Full Name</label>
              <input
                required
                className="input-field"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Email Address</label>
              <input
                required
                type="email"
                className="input-field"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Phone</label>
              <input
                className="input-field"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>
          {renderPermissionCheckboxes()}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setEditingAdmin(null)} className="btn-secondary py-2">
              Cancel
            </button>
            <button type="submit" disabled={updateMutation.isPending} className="btn-primary py-2">
              {updateMutation.isPending ? <Spinner size="sm" /> : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        isOpen={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title="Reset Administrator Password"
        subtitle={resetTarget?.email}
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            resetPwdMutation.mutate({ id: resetTarget._id, password: newPassword });
          }}
          className="space-y-4"
        >
          <div>
            <label className="label-text">New Password</label>
            <input
              required
              type="password"
              className="input-field"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 8 chars, upper, lower, number"
            />
            <p className="mt-1 text-xs text-slate-500">
              All active sessions for this administrator will be revoked immediately.
            </p>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setResetTarget(null)} className="btn-secondary py-2">
              Cancel
            </button>
            <button type="submit" disabled={resetPwdMutation.isPending} className="btn-primary py-2">
              {resetPwdMutation.isPending ? <Spinner size="sm" /> : 'Reset Password'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Admin Activity Inspector Modal */}
      <Modal
        isOpen={Boolean(inspectAdminId)}
        onClose={() => setInspectAdminId(null)}
        title="Administrator Activity"
        subtitle={inspectedData?.data?.admin?.email}
        maxWidth="max-w-2xl"
      >
        {inspectLoading ? (
          <div className="flex justify-center py-8">
            <Spinner size="md" label="Loading activity..." />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              <span>
                Products created:{' '}
                <strong className="text-navy-900">{inspectedData?.data?.productCount ?? 0}</strong>
              </span>
              <span>
                Permissions:{' '}
                <strong className="text-navy-900">
                  {inspectedData?.data?.admin?.permissions?.length ?? 0}
                </strong>
              </span>
            </div>
            {(inspectedData?.data?.activityLogs || []).length === 0 ? (
              <EmptyState icon={Activity} title="No actions recorded" description="Actions by this admin will show here." />
            ) : (
              <ul className="divide-y divide-slate-100">
                {inspectedData.data.activityLogs.map((log) => (
                  <li key={log._id} className="py-2.5 text-sm">
                    <p className="text-navy-900">{log.description}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {log.action} · {formatDateTime(log.timestamp)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        title="Delete Administrator"
        message={`Are you sure you want to permanently delete ${deleteTarget?.email}? This action cannot be undone.`}
        confirmLabel="Delete Account"
        isLoading={deleteMutation.isPending}
      />
    </DashboardLayout>
  );
};
