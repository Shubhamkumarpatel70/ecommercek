import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  CheckCircle2,
  Eye,
  Heart,
  Search,
  Trash2,
  Users,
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

export const ManageCustomersPage = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [viewCustomerId, setViewCustomerId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['super-admin-customers', { page, search, status: statusFilter }],
    queryFn: () =>
      superAdminService.listCustomers({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: statusFilter,
      }),
  });

  const { data: detailData, isLoading: detailLoading } = useQuery({
    queryKey: ['super-admin-customer-detail', viewCustomerId],
    queryFn: () => superAdminService.getCustomerById(viewCustomerId),
    enabled: Boolean(viewCustomerId),
  });

  const customers = data?.data?.customers || [];
  const meta = data?.meta;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['super-admin-customers'] });
    queryClient.invalidateQueries({ queryKey: ['super-admin-overview'] });
  };

  const statusMutation = useMutation({
    mutationFn: ({ id, status, reason }) =>
      superAdminService.updateCustomerStatus(id, { status, reason }),
    onSuccess: (res) => {
      toast.success(res.message || 'Customer status updated');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: superAdminService.deleteCustomer,
    onSuccess: () => {
      toast.success('Customer deleted');
      setDeleteTarget(null);
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const inspected = detailData?.data?.customer;
  const wishlistItems = detailData?.data?.wishlistItems || [];

  return (
    <DashboardLayout
      title="Customer Management"
      subtitle="Search registered customers, inspect profiles, and manage account status"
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
              placeholder="Search customers by name or email..."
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

        <div className="card overflow-hidden">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center">
              <Spinner size="md" label="Loading customers..." />
            </div>
          ) : customers.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Users}
                title="No customers found"
                description="Registered customers will appear here automatically."
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Customer</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Email</th>
                      <th className="px-5 py-3">Wishlist</th>
                      <th className="px-5 py-3">Joined</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customers.map((customer) => {
                      const status = getUserStatus(customer);
                      return (
                        <tr key={customer._id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-navy-900">{customer.name}</p>
                            <p className="text-xs text-slate-500">{customer.email}</p>
                          </td>
                          <td className="px-5 py-3.5">
                            <StatusBadge status={status} />
                          </td>
                          <td className="px-5 py-3.5">
                            <StatusBadge status={customer.isVerified ? 'VERIFIED' : 'UNVERIFIED'} />
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
                              <Heart className="h-3.5 w-3.5 text-rose-500" />
                              {customer.wishlistCount ?? 0}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-500">
                            {formatDate(customer.createdAt)}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setViewCustomerId(customer._id)}
                                title="View profile"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-600"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              {status === 'ACTIVE' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      statusMutation.mutate({
                                        id: customer._id,
                                        status: 'INACTIVE',
                                      })
                                    }
                                    title="Deactivate"
                                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-800"
                                  >
                                    <UserX className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      statusMutation.mutate({
                                        id: customer._id,
                                        status: 'SUSPENDED',
                                        reason: 'Suspended by Super Admin',
                                      })
                                    }
                                    title="Suspend"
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
                                      id: customer._id,
                                      status: 'ACTIVE',
                                    })
                                  }
                                  title="Activate"
                                  className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                                >
                                  <CheckCircle2 className="h-4 w-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(customer)}
                                title="Delete customer"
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

      {/* Customer Profile Modal */}
      <Modal
        isOpen={Boolean(viewCustomerId)}
        onClose={() => setViewCustomerId(null)}
        title="Customer Profile"
        subtitle={inspected?.email}
        maxWidth="max-w-lg"
      >
        {detailLoading ? (
          <div className="flex justify-center py-8">
            <Spinner size="md" label="Loading profile..." />
          </div>
        ) : inspected ? (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-4">
              <div>
                <p className="text-xs text-slate-500">Full Name</p>
                <p className="font-semibold text-navy-900">{inspected.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Status</p>
                <StatusBadge status={getUserStatus(inspected)} />
              </div>
              <div>
                <p className="text-xs text-slate-500">Joined</p>
                <p className="text-slate-700">{formatDateTime(inspected.createdAt)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Last Login</p>
                <p className="text-slate-700">{formatDateTime(inspected.lastLoginAt)}</p>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Wishlist ({wishlistItems.length})
              </h3>
              {wishlistItems.length === 0 ? (
                <p className="text-xs text-slate-500">No saved items yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {wishlistItems.map((p) => (
                    <li
                      key={p._id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-navy-900">{p.title}</span>
                      <StatusBadge status={p.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        title="Delete Customer Account"
        message={`Permanently delete ${deleteTarget?.email} and their wishlist? This cannot be undone.`}
        confirmLabel="Delete Customer"
        isLoading={deleteMutation.isPending}
      />
    </DashboardLayout>
  );
};
