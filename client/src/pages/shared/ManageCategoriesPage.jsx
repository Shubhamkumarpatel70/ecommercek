import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderTree, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { Spinner } from '../../components/common/Spinner';
import { categoryService } from '../../services/categoryService';
import { getErrorMessage } from '../../services/api';

const emptyForm = {
  name: '',
  description: '',
  imageUrl: '',
  parentCategory: '',
  sortOrder: 0,
  isActive: true,
  isFeatured: false,
};

export const ManageCategoriesPage = ({ navItems, badgeLabel, theme }) => {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const { data, isLoading } = useQuery({
    queryKey: ['categories-manage'],
    queryFn: () => categoryService.list({ includeInactive: true }),
  });

  const categories = data?.data?.categories || [];
  const parentOptions = categories.filter((c) => !c.parentCategory && c._id !== editing?._id);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['categories-manage'] });
    queryClient.invalidateQueries({ queryKey: ['categories-public'] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editing ? categoryService.update(editing._id, payload) : categoryService.create(payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Category saved');
      setModalOpen(false);
      setEditing(null);
      setForm(emptyForm);
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: categoryService.remove,
    onSuccess: () => {
      toast.success('Category deleted');
      setDeleteTarget(null);
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      name: cat.name || '',
      description: cat.description || '',
      imageUrl: cat.image?.url || '',
      parentCategory: cat.parentCategory?._id || '',
      sortOrder: cat.sortOrder ?? 0,
      isActive: cat.isActive ?? true,
      isFeatured: Boolean(cat.isFeatured),
    });
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveMutation.mutate({
      ...form,
      parentCategory: form.parentCategory || null,
      sortOrder: Number(form.sortOrder) || 0,
    });
  };

  return (
    <DashboardLayout
      title="Category Management"
      subtitle="Organize parent categories, subcategories, ordering, and homepage visibility"
      badgeLabel={badgeLabel}
      navItems={navItems}
      theme={theme}
    >
      <div className="space-y-4">
        <div className="flex justify-end">
          <button type="button" onClick={openCreate} className="btn-primary py-2">
            <Plus className="h-4 w-4" />
            Add Category
          </button>
        </div>

        <div className="card overflow-hidden">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center">
              <Spinner size="md" label="Loading categories..." />
            </div>
          ) : categories.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={FolderTree}
                title="No categories yet"
                description="Create parent and child categories to structure your product catalog."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3">Parent</th>
                    <th className="px-5 py-3">Order</th>
                    <th className="px-5 py-3">Featured</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categories.map((cat) => (
                    <tr key={cat._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {cat.image?.url ? (
                            <img
                              src={cat.image.url}
                              alt={cat.name}
                              className="h-10 w-10 rounded-lg border border-slate-200 object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                              <FolderTree className="h-4 w-4" />
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-navy-900">{cat.name}</p>
                            <p className="font-mono text-[11px] text-slate-500">/{cat.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {cat.parentCategory?.name || 'Root'}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">{cat.sortOrder ?? 0}</td>
                      <td className="px-5 py-3.5">
                        {cat.isFeatured ? (
                          <StatusBadge status="ACTIVE" label="Featured" />
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={cat.isActive ? 'ACTIVE' : 'INACTIVE'} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(cat)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-600"
                            title="Edit category"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(cat)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                            title="Delete category"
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
        title={editing ? 'Edit Category' : 'Add Category'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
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
            <label className="label-text">Parent Category</label>
            <select
              className="input-field"
              value={form.parentCategory}
              onChange={(e) => setForm({ ...form, parentCategory: e.target.value })}
            >
              <option value="">None (Root Category)</option>
              {parentOptions.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">Image URL</label>
            <input
              type="url"
              className="input-field"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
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
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text">Sort Order</label>
              <input
                type="number"
                min="0"
                className="input-field"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
              />
            </div>
            <div className="flex flex-col justify-end gap-2 pb-1 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                Active
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                />
                Featured on homepage
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary py-2">
              Cancel
            </button>
            <button type="submit" disabled={saveMutation.isPending} className="btn-primary py-2">
              {saveMutation.isPending ? <Spinner size="sm" /> : 'Save Category'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        title="Delete Category"
        message={`Delete "${deleteTarget?.name}"? Categories with subcategories or products cannot be deleted.`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </DashboardLayout>
  );
};
