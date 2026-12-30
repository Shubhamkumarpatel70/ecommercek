import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Calendar,
  ExternalLink,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { Spinner } from '../../components/common/Spinner';
import { StatusBadge } from '../../components/common/StatusBadge';
import { bannerService } from '../../services/bannerService';
import { mediaService } from '../../services/mediaService';
import { getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/format';
import { SUPER_ADMIN_NAV_ITEMS } from './navItems';

const PLACEMENTS = ['HERO', 'HOME_MID', 'HOME_BOTTOM', 'CATEGORY_TOP'];

const EMPTY_FORM = {
  title: '',
  subtitle: '',
  imageUrl: '',
  imagePublicId: '',
  ctaText: 'Explore Deals',
  ctaUrl: '/products',
  placement: 'HERO',
  sortOrder: 0,
  isActive: true,
  startDate: '',
  endDate: '',
};

const toDateInput = (val) => {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

export const ManageBannersPage = () => {
  const queryClient = useQueryClient();
  const [placementFilter, setPlacementFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['managed-banners', { placementFilter, statusFilter }],
    queryFn: () =>
      bannerService.listManaged({
        placement: placementFilter !== 'ALL' ? placementFilter : undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
      }),
  });

  const banners = data?.data?.banners || [];

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['managed-banners'] });
    queryClient.invalidateQueries({ queryKey: ['home-data'] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingBanner
        ? bannerService.update(editingBanner._id, payload)
        : bannerService.create(payload),
    onSuccess: () => {
      toast.success(editingBanner ? 'Banner updated' : 'Banner created');
      setModalOpen(false);
      setEditingBanner(null);
      setForm(EMPTY_FORM);
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to save banner')),
  });

  const toggleMutation = useMutation({
    mutationFn: (banner) => bannerService.update(banner._id, { isActive: !banner.isActive }),
    onSuccess: () => {
      toast.success('Banner status updated');
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to update status')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => bannerService.remove(id),
    onSuccess: () => {
      toast.success('Banner deleted');
      setDeleteTarget(null);
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to delete banner')),
  });

  const openCreate = () => {
    setEditingBanner(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (banner) => {
    setEditingBanner(banner);
    setForm({
      title: banner.title || '',
      subtitle: banner.subtitle || '',
      imageUrl: banner.image?.url || '',
      imagePublicId: banner.image?.publicId || '',
      ctaText: banner.ctaText || 'Explore Deals',
      ctaUrl: banner.ctaUrl || '/products',
      placement: banner.placement || 'HERO',
      sortOrder: banner.sortOrder ?? 0,
      isActive: banner.isActive !== false,
      startDate: toDateInput(banner.startDate),
      endDate: toDateInput(banner.endDate),
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const res = await mediaService.uploadSingle(file, 'banners');
      const uploaded = res?.data?.image || res?.data;
      if (uploaded?.url) {
        setForm((prev) => ({
          ...prev,
          imageUrl: uploaded.url,
          imagePublicId: uploaded.publicId || '',
        }));
        toast.success('Banner image uploaded');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Upload failed. You can paste an image URL instead.'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.imageUrl.trim()) {
      toast.error('Title and image URL are required');
      return;
    }
    saveMutation.mutate({
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      image: { url: form.imageUrl.trim(), publicId: form.imagePublicId || '' },
      ctaText: form.ctaText.trim() || 'Explore Deals',
      ctaUrl: form.ctaUrl.trim() || '/products',
      placement: form.placement,
      sortOrder: Number(form.sortOrder) || 0,
      isActive: Boolean(form.isActive),
      startDate: form.startDate || null,
      endDate: form.endDate || null,
    });
  };

  return (
    <DashboardLayout
      title="Manage Banners"
      subtitle="Control hero sliders, promotional banners, placements, and schedule windows"
      badgeLabel="Super Admin"
      navItems={SUPER_ADMIN_NAV_ITEMS}
      theme="super-admin"
    >
      <div className="space-y-4">
        <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2.5">
            <select
              value={placementFilter}
              onChange={(e) => setPlacementFilter(e.target.value)}
              className="input-field w-44 py-2 text-xs"
            >
              <option value="ALL">All placements</option>
              {PLACEMENTS.map((p) => (
                <option key={p} value={p}>
                  {p.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field w-36 py-2 text-xs"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
          <button type="button" onClick={openCreate} className="btn-primary py-2 text-sm">
            <Plus className="h-4 w-4" />
            Add Banner
          </button>
        </div>

        {isLoading ? (
          <div className="flex h-60 items-center justify-center">
            <Spinner size="lg" label="Loading banners..." />
          </div>
        ) : banners.length === 0 ? (
          <div className="card p-8">
            <EmptyState
              icon={ImageIcon}
              title="No banners found"
              description="Create a hero or promotional banner to highlight featured campaigns on the storefront."
              action={
                <button type="button" onClick={openCreate} className="btn-primary py-2">
                  <Plus className="h-4 w-4" />
                  Create First Banner
                </button>
              }
            />
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {banners.map((banner) => (
              <div key={banner._id} className="card overflow-hidden">
                <div className="relative aspect-[16/7] w-full bg-slate-100">
                  {banner.image?.url ? (
                    <img
                      src={banner.image.url}
                      alt={banner.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-300">
                      <ImageIcon className="h-10 w-10" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/75 via-transparent to-transparent" />
                  <div className="absolute left-3 top-3 flex items-center gap-2">
                    <span className="rounded-md bg-navy-900/80 px-2 py-0.5 text-[11px] font-semibold text-white">
                      {banner.placement.replace(/_/g, ' ')}
                    </span>
                    <StatusBadge status={banner.isActive ? 'ACTIVE' : 'INACTIVE'} />
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <h3 className="truncate text-base font-bold">{banner.title}</h3>
                    {banner.subtitle && (
                      <p className="truncate text-xs text-slate-200">{banner.subtitle}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                  <div className="space-y-1 text-slate-500">
                    <p className="flex items-center gap-1.5">
                      <ExternalLink className="h-3.5 w-3.5 text-brand-600" />
                      <span className="font-medium text-slate-700">{banner.ctaText}</span>
                      <span className="text-slate-400">→ {banner.ctaUrl}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>
                        Order: <strong className="text-slate-700">{banner.sortOrder}</strong>
                        {(banner.startDate || banner.endDate) &&
                          ` · ${formatDate(banner.startDate)} – ${formatDate(banner.endDate)}`}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleMutation.mutate(banner)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {banner.isActive ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(banner)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-brand-600"
                      title="Edit banner"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(banner)}
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                      title="Delete banner"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBanner ? 'Edit Banner' : 'Create Banner'}
        subtitle="Use a landscape image URL or upload via Cloudinary"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field"
              placeholder="e.g., Festive Tech Deals — Up to 40% Off"
              required
            />
          </div>

          <div>
            <label className="label-text">Subtitle</label>
            <textarea
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              className="input-field min-h-[70px]"
              placeholder="Short supporting line..."
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="label-text mb-0">Image URL *</label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Uploading...' : 'Upload Image'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
            </div>
            <input
              type="url"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value, imagePublicId: '' })}
              className="input-field"
              placeholder="https://images.unsplash.com/..."
              required
            />
            {form.imageUrl && (
              <div className="mt-2 aspect-[16/6] overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                <img src={form.imageUrl} alt="Preview" className="h-full w-full object-cover" />
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label-text">CTA Button Text</label>
              <input
                type="text"
                value={form.ctaText}
                onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">CTA Destination URL / Path</label>
              <input
                type="text"
                value={form.ctaUrl}
                onChange={(e) => setForm({ ...form, ctaUrl: e.target.value })}
                className="input-field"
                placeholder="/products or https://..."
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label-text">Placement</label>
              <select
                value={form.placement}
                onChange={(e) => setForm({ ...form, placement: e.target.value })}
                className="input-field"
              >
                {PLACEMENTS.map((p) => (
                  <option key={p} value={p}>
                    {p.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Sort Order</label>
              <input
                type="number"
                min="0"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label-text">Start Date (optional)</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">End Date (optional)</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            Active (visible on storefront within schedule)
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary py-2">
              Cancel
            </button>
            <button type="submit" disabled={saveMutation.isPending} className="btn-primary py-2">
              {saveMutation.isPending ? 'Saving...' : editingBanner ? 'Save Changes' : 'Create Banner'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        title="Delete Banner"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This cannot be undone.`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </DashboardLayout>
  );
};
