import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Pagination } from '../../components/common/Pagination';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { Spinner } from '../../components/common/Spinner';
import { productService } from '../../services/productService';
import { affiliateLinkService } from '../../services/affiliateLinkService';
import { categoryService } from '../../services/categoryService';
import { useAuth } from '../../hooks/useAuth';
import { getErrorMessage } from '../../services/api';
import { formatCurrency } from '../../utils/format';
import { PERMISSIONS, ROLES } from '../../utils/constants';

export const ManageProductsPage = ({ basePath, navItems, badgeLabel, theme }) => {
  const { user, hasPermission } = useAuth();
  const isSuperAdmin = user?.role === ROLES.SUPER_ADMIN;
  const canCreate = isSuperAdmin || hasPermission(PERMISSIONS.PRODUCTS_CREATE);
  const canEdit = isSuperAdmin || hasPermission(PERMISSIONS.PRODUCTS_EDIT);
  const canDelete = isSuperAdmin || hasPermission(PERMISSIONS.PRODUCTS_DELETE);
  const canPublish = isSuperAdmin || hasPermission(PERMISSIONS.PRODUCTS_PUBLISH);

  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: catData } = useQuery({
    queryKey: ['categories-manage'],
    queryFn: () => categoryService.list({ includeInactive: true }),
  });

  const { data, isLoading } = useQuery({
    queryKey: [
      'products-manage',
      { page, search, status: statusFilter, category: categoryFilter },
    ],
    queryFn: () =>
      productService.listManaged({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: statusFilter,
        category: categoryFilter,
      }),
  });

  const products = data?.data?.products || [];
  const meta = data?.meta;
  const categories = catData?.data?.categories || [];

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['products-manage'] });
    queryClient.invalidateQueries({ queryKey: ['super-admin-overview'] });
    queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
  };

  const approveMutation = useMutation({
    mutationFn: productService.approve,
    onSuccess: (res) => {
      toast.success(res.message || 'Product approved');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const syncPricesMutation = useMutation({
    mutationFn: () => affiliateLinkService.syncAllPrices(40),
    onSuccess: (res) => {
      toast.success(res.message || 'Price sync finished');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }) => productService.reject(id, reason),
    onSuccess: () => {
      toast.success('Product submission rejected');
      setRejectTarget(null);
      setRejectReason('');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const submitMutation = useMutation({
    mutationFn: productService.submitForApproval,
    onSuccess: () => {
      toast.success('Submitted for Super Admin approval');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, publish }) => productService.togglePublish(id, publish),
    onSuccess: (res) => {
      toast.success(res.message || 'Status updated');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const featuredMutation = useMutation({
    mutationFn: ({ id, isFeatured }) => productService.toggleFeatured(id, isFeatured),
    onSuccess: (res) => {
      toast.success(res.message || 'Featured flag updated');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: productService.remove,
    onSuccess: () => {
      toast.success('Product deleted');
      setDeleteTarget(null);
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <DashboardLayout
      title="Product Management"
      subtitle="Create, review, approve, publish, and organize affiliate products"
      badgeLabel={badgeLabel}
      navItems={navItems}
      theme={theme}
    >
      <div className="space-y-4">
        <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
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
                placeholder="Search products or tags..."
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
              <option value="DRAFT">Draft</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="PUBLISHED">Published</option>
              <option value="REJECTED">Rejected</option>
              <option value="ARCHIVED">Archived</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="input-field w-full py-2 sm:w-48"
            >
              <option value="ALL">All categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.parentCategory ? `— ${c.name}` : c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canEdit && (
              <button
                type="button"
                disabled={syncPricesMutation.isPending}
                onClick={() => syncPricesMutation.mutate()}
                className="btn-secondary py-2 text-sm"
                title="Check live prices from active affiliate links"
              >
                <RefreshCw
                  className={`h-4 w-4 ${syncPricesMutation.isPending ? 'animate-spin' : ''}`}
                />
                {syncPricesMutation.isPending ? 'Syncing...' : 'Sync Prices'}
              </button>
            )}
            {canCreate && (
              <Link to={`${basePath}/create`} className="btn-primary py-2">
                <Plus className="h-4 w-4" />
                Add Product
              </Link>
            )}
          </div>
        </div>

        <div className="card overflow-hidden">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center">
              <Spinner size="md" label="Loading products..." />
            </div>
          ) : products.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Package}
                title="No products found"
                description="Add a new product or adjust your search and filters."
                action={
                  canCreate ? (
                    <Link to={`${basePath}/create`} className="btn-primary py-2">
                      <Plus className="h-4 w-4" />
                      Add Product
                    </Link>
                  ) : null
                }
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Product</th>
                      <th className="px-5 py-3">Category</th>
                      <th className="px-5 py-3">Price</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-center">Links</th>
                      <th className="px-5 py-3 text-center">Views / Clicks</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((product) => {
                      const primaryImg =
                        product.images?.find((img) => img.isPrimary)?.url || product.images?.[0]?.url;

                      return (
                        <tr key={product._id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              {primaryImg ? (
                                <img
                                  src={primaryImg}
                                  alt={product.title}
                                  className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 object-cover"
                                />
                              ) : (
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                                  <Package className="h-4 w-4" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="max-w-[220px] truncate font-semibold text-navy-900">
                                  {product.title}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {product.brand?.name || 'No brand'} · by {product.createdBy?.name || '—'}
                                </p>
                                {product.status === 'REJECTED' && product.rejectionReason && (
                                  <p className="mt-0.5 max-w-[220px] truncate text-[11px] text-red-600">
                                    Reason: {product.rejectionReason}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-600">
                            {product.category?.name || '—'}
                          </td>
                          <td className="px-5 py-3.5 text-xs">
                            <p className="font-semibold text-navy-900">
                              {formatCurrency(product.currentPrice, product.currency)}
                            </p>
                            {product.discountPercentage > 0 && (
                              <p className="text-[11px] text-emerald-700">
                                {product.discountPercentage}% off
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            <StatusBadge status={product.status} />
                          </td>
                          <td className="px-5 py-3.5 text-center text-xs font-medium text-slate-700">
                            {product.affiliateLinkCount ?? 0}
                          </td>
                          <td className="px-5 py-3.5 text-center text-xs text-slate-600">
                            {product.viewCount ?? 0} /{' '}
                            <strong className="text-brand-700">{product.clickCount ?? 0}</strong>
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-end gap-1">
                              {isSuperAdmin && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    featuredMutation.mutate({
                                      id: product._id,
                                      isFeatured: !product.isFeatured,
                                    })
                                  }
                                  title={product.isFeatured ? 'Remove featured' : 'Mark featured'}
                                  className={`rounded-lg p-1.5 ${
                                    product.isFeatured
                                      ? 'text-amber-500 hover:bg-amber-50'
                                      : 'text-slate-400 hover:bg-slate-100'
                                  }`}
                                >
                                  <Star className={`h-4 w-4 ${product.isFeatured ? 'fill-amber-500' : ''}`} />
                                </button>
                              )}

                              {isSuperAdmin && product.status === 'PENDING_APPROVAL' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => approveMutation.mutate(product._id)}
                                    title="Approve & publish"
                                    className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                                  >
                                    <CheckCircle2 className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectTarget(product);
                                      setRejectReason('');
                                    }}
                                    title="Reject submission"
                                    className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                                  >
                                    <XCircle className="h-4 w-4" />
                                  </button>
                                </>
                              )}

                              {!canPublish &&
                                (product.status === 'DRAFT' || product.status === 'REJECTED') && (
                                  <button
                                    type="button"
                                    onClick={() => submitMutation.mutate(product._id)}
                                    title="Submit for approval"
                                    className="rounded-lg p-1.5 text-brand-600 hover:bg-brand-50"
                                  >
                                    <Send className="h-4 w-4" />
                                  </button>
                                )}

                              {canPublish && product.status !== 'PENDING_APPROVAL' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    publishMutation.mutate({
                                      id: product._id,
                                      publish: product.status !== 'PUBLISHED',
                                    })
                                  }
                                  title={product.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                                  className="rounded-lg px-2 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-50"
                                >
                                  {product.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                                </button>
                              )}

                              {canEdit && (
                                <Link
                                  to={`${basePath}/edit/${product._id}`}
                                  title="Edit product"
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-600"
                                >
                                  <Pencil className="h-4 w-4" />
                                </Link>
                              )}

                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(product)}
                                  title="Delete product"
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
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

      {/* Reject Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject Product Submission"
        subtitle={rejectTarget?.title}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            rejectMutation.mutate({ id: rejectTarget._id, reason: rejectReason });
          }}
          className="space-y-4"
        >
          <div>
            <label className="label-text">Rejection Reason *</label>
            <textarea
              required
              minLength={3}
              rows={3}
              className="input-field"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain what needs to be fixed before approval..."
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setRejectTarget(null)} className="btn-secondary py-2">
              Cancel
            </button>
            <button
              type="submit"
              disabled={rejectMutation.isPending}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              {rejectMutation.isPending ? <Spinner size="sm" /> : 'Reject Product'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        title="Delete Product"
        message={`Permanently delete "${deleteTarget?.title}" and its affiliate links?`}
        confirmLabel="Delete Product"
        isLoading={deleteMutation.isPending}
      />
    </DashboardLayout>
  );
};
