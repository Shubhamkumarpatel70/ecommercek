import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { Spinner } from '../../components/common/Spinner';
import { brandService } from '../../services/brandService';
import { getErrorMessage } from '../../services/api';

const emptyForm = {
  name: '',
  description: '',
  logoUrl: '',
  websiteUrl: '',
  isActive: true,
};

export const ManageBrandsPage = ({ navItems, badgeLabel, theme }) => {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const { data, isLoading } = useQuery({
    queryKey: ['brands-manage'],
    queryFn: () => brandService.list({ includeInactive: true }),
  });

  const brands = data?.data?.brands || [];

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['brands-manage'] });
    queryClient.invalidateQueries({ queryKey: ['brands-public'] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editing ? brandService.update(editing._id, payload) : brandService.create(payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Brand saved');
      setModalOpen(false);
      setEditing(null);
      setForm(emptyForm);
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: brandService.remove,
    onSuccess: () => {
      toast.success('Brand deleted');
      setDeleteTarget(null);
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const openEdit = (brand) => {
    setEditing(brand);
    setForm({
      name: brand.name || '',
      description: brand.description || '',
      logoUrl: brand.logo?.url || '',
      websiteUrl: brand.websiteUrl || '',
      isActive: brand.isActive ?? true,
    });
    setModalOpen(true);
  };

  return (
    <DashboardLayout
      title="Brand Management"
      subtitle="Manage product brands displayed in filters and product pages"
      badgeLabel={badgeLabel}
      navItems={navItems}
      theme={theme}
    >
      <div className="space-y-4">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setForm(emptyForm);
              setModalOpen(true);
            }}
            className="btn-primary py-2"
          >
            <Plus className="h-4 w-4" />
            Add Brand
          </button>
        </div>

        <div className="card overflow-hidden">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center">
              <Spinner size="md" label="Loading brands..." />
            </div>
          ) : brands.length === 0 ? (
            <div className="p-6">
              <EmptyState icon={Tag} title="No brands yet" description="Add brands to tag your products." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Brand</th>
                    <th className="px-5 py-3">Website</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {brands.map((brand) => (
                    <tr key={brand._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-navy-900">{brand.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">/{brand.slug}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {brand.websiteUrl ? (
                          <a
                            href={brand.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-brand-600 hover:underline"
                          >
                            {brand.websiteUrl}
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={brand.isActive ? 'ACTIVE' : 'INACTIVE'} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(brand)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(brand)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Brand' : 'Add Brand'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate(form);
          }}
          className="space-y-4"
        >
          <div>
            <label className="label-text">Name *</label>
            <input
              required
              className="input-field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Logo URL</label>
            <input
              type="url"
              className="input-field"
              value={form.logoUrl}
              onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
              placeholder="https://..."
            />
          </div>
          <div>
            <label className="label-text">Official Website URL</label>
            <input
              type="url"
              className="input-field"
              value={form.websiteUrl}
              onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
              placeholder="https://..."
            />
          </div>
          <div>
            <label className="label-text">Description</label>
            <textarea
              rows={2}
              className="input-field"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            Active
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary py-2">
              Cancel
            </button>
            <button type="submit" disabled={saveMutation.isPending} className="btn-primary py-2">
              {saveMutation.isPending ? <Spinner size="sm" /> : 'Save Brand'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        title="Delete Brand"
        message={`Delete "${deleteTarget?.name}"? Brands linked to products cannot be deleted.`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </DashboardLayout>
  );
};
