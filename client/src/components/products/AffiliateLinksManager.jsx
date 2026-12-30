import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Link2, Pencil, Plus, RefreshCw, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { affiliateLinkService } from '../../services/affiliateLinkService';
import { getErrorMessage } from '../../services/api';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { StatusBadge } from '../common/StatusBadge';
import { Spinner } from '../common/Spinner';

const emptyLink = {
  marketplaceName: '',
  affiliateUrl: '',
  buttonText: '',
  priceOnMarketplace: '',
  isActive: true,
  isPrimary: false,
};

export const AffiliateLinksManager = ({
  productId = null,
  links = [],
  onDraftLinksChange = null,
  suggestedLink = null,
  onConsumeSuggested = null,
}) => {
  const queryClient = useQueryClient();
  const isPersisted = Boolean(productId);
  const [form, setForm] = useState(emptyLink);
  const [editingId, setEditingId] = useState(null);
  const [checkingId, setCheckingId] = useState(null);

  // Pull suggested link from Method 3 (Product URL Import) if triggered
  useEffect(() => {
    if (!suggestedLink) return;
    setForm({
      marketplaceName: suggestedLink.marketplaceName || '',
      affiliateUrl: suggestedLink.productUrl || '',
      buttonText: suggestedLink.suggestedButtonText || 'View Deal',
      priceOnMarketplace: '',
      isActive: true,
      isPrimary: links.length === 0,
    });
    if (onConsumeSuggested) onConsumeSuggested();
  }, [suggestedLink, links.length, onConsumeSuggested]);

  const refreshProduct = () => {
    if (productId) {
      queryClient.invalidateQueries({ queryKey: ['product-manage', productId] });
      queryClient.invalidateQueries({ queryKey: ['products-manage'] });
    }
  };

  const createMutation = useMutation({
    mutationFn: (payload) => affiliateLinkService.create({ ...payload, productId }),
    onSuccess: () => {
      toast.success('Affiliate link added');
      setForm(emptyLink);
      refreshProduct();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => affiliateLinkService.update(id, payload),
    onSuccess: () => {
      toast.success('Affiliate link updated');
      setEditingId(null);
      setForm(emptyLink);
      refreshProduct();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: affiliateLinkService.remove,
    onSuccess: () => {
      toast.success('Affiliate link removed');
      refreshProduct();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const refreshPriceMutation = useMutation({
    mutationFn: (linkId) => affiliateLinkService.refreshPrice(linkId),
    onMutate: (linkId) => setCheckingId(linkId),
    onSuccess: (res) => {
      const status = res?.data?.sync?.status;
      if (status === 'OK') {
        toast.success(res.message || 'Live price updated!');
      } else {
        toast.warning(res.message || 'Could not auto-fetch price from this store.');
      }
      refreshProduct();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
    onSettled: () => setCheckingId(null),
  });

  const handleSave = (e) => {
    e.preventDefault();
    const cleaned = {
      marketplaceName: form.marketplaceName.trim(),
      affiliateUrl: form.affiliateUrl.trim(),
      buttonText: form.buttonText.trim() || `Buy on ${form.marketplaceName.trim()}`,
      priceOnMarketplace:
        form.priceOnMarketplace === '' ? null : Number(form.priceOnMarketplace),
      isActive: form.isActive,
      isPrimary: form.isPrimary || links.length === 0,
    };

    if (!cleaned.marketplaceName || !/^https?:\/\/.+/i.test(cleaned.affiliateUrl)) {
      toast.error('Enter a marketplace name and a valid http/https affiliate URL');
      return;
    }

    if (isPersisted) {
      if (editingId) {
        updateMutation.mutate({ id: editingId, payload: cleaned });
      } else {
        createMutation.mutate(cleaned);
      }
    } else if (onDraftLinksChange) {
      if (editingId !== null) {
        const updated = links.map((l, idx) =>
          idx === editingId
            ? cleaned
            : cleaned.isPrimary
              ? { ...l, isPrimary: false }
              : l
        );
        onDraftLinksChange(updated);
        setEditingId(null);
      } else {
        const next = cleaned.isPrimary
          ? links.map((l) => ({ ...l, isPrimary: false }))
          : [...links];
        next.push(cleaned);
        onDraftLinksChange(next);
      }
      setForm(emptyLink);
    }
  };

  const handleEdit = (link, idx) => {
    setEditingId(isPersisted ? link._id : idx);
    setForm({
      marketplaceName: link.marketplaceName || '',
      affiliateUrl: link.affiliateUrl || '',
      buttonText: link.buttonText || '',
      priceOnMarketplace: link.priceOnMarketplace ?? '',
      isActive: link.isActive ?? true,
      isPrimary: Boolean(link.isPrimary),
    });
  };

  const handleDelete = (link, idx) => {
    if (isPersisted) {
      deleteMutation.mutate(link._id);
    } else if (onDraftLinksChange) {
      const next = links.filter((_, i) => i !== idx);
      if (next.length > 0 && !next.some((l) => l.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      onDraftLinksChange(next);
    }
  };

  const handleTogglePrimary = (link, idx) => {
    if (isPersisted) {
      updateMutation.mutate({ id: link._id, payload: { isPrimary: true } });
    } else if (onDraftLinksChange) {
      onDraftLinksChange(links.map((l, i) => ({ ...l, isPrimary: i === idx })));
    }
  };

  const handleToggleActive = (link, idx) => {
    if (isPersisted) {
      updateMutation.mutate({ id: link._id, payload: { isActive: !link.isActive } });
    } else if (onDraftLinksChange) {
      onDraftLinksChange(
        links.map((l, i) => (i === idx ? { ...l, isActive: !l.isActive } : l))
      );
    }
  };

  return (
    <div className="card space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
            <Link2 className="h-4 w-4 text-brand-600" />
            Multiple Affiliate Marketplace Links ({links.length})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Add Amazon, Flipkart, or other store offers. Links redirect securely via{' '}
            <code className="font-mono">/go/:id</code>.
          </p>
        </div>
      </div>

      {/* Add/Edit Link Form */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="label-text text-xs">Marketplace *</label>
          <input
            className="input-field py-2 text-xs"
            value={form.marketplaceName}
            onChange={(e) => setForm({ ...form, marketplaceName: e.target.value })}
            placeholder="Amazon, Flipkart..."
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label-text text-xs">Affiliate URL *</label>
          <input
            type="url"
            className="input-field py-2 text-xs"
            value={form.affiliateUrl}
            onChange={(e) => setForm({ ...form, affiliateUrl: e.target.value })}
            placeholder="https://www.amazon.in/dp/..."
          />
        </div>
        <div>
          <label className="label-text text-xs">Button Text</label>
          <input
            className="input-field py-2 text-xs"
            value={form.buttonText}
            onChange={(e) => setForm({ ...form, buttonText: e.target.value })}
            placeholder="Buy on Amazon"
          />
        </div>
        <div>
          <label className="label-text text-xs">Store Price (optional)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            className="input-field py-2 text-xs"
            value={form.priceOnMarketplace}
            onChange={(e) => setForm({ ...form, priceOnMarketplace: e.target.value })}
            placeholder="e.g., 26990"
          />
        </div>
        <div className="flex items-center gap-4 pt-4 text-xs sm:col-span-2">
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            Active
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={form.isPrimary}
              onChange={(e) => setForm({ ...form, isPrimary: e.target.checked })}
            />
            Primary marketplace
          </label>
        </div>
        <div className="flex items-end justify-end gap-2">
          {editingId !== null && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyLink);
              }}
              className="btn-secondary py-2 text-xs"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={createMutation.isPending || updateMutation.isPending}
            className="btn-primary py-2 text-xs"
          >
            {createMutation.isPending || updateMutation.isPending ? (
              <Spinner size="sm" />
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                {editingId !== null ? 'Update Link' : 'Add Link'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Existing Links List */}
      {links.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 py-5 text-center text-xs text-slate-500">
          No affiliate links attached yet. Add at least one store offer above.
        </p>
      ) : (
        <div className="space-y-2">
          {links.map((link, idx) => (
            <div
              key={link._id || idx}
              className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-navy-900">
                    {link.marketplaceName}
                  </span>
                  {link.isPrimary && (
                    <span className="inline-flex items-center gap-1 rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700">
                      <Star className="h-2.5 w-2.5 fill-brand-600" /> Primary
                    </span>
                  )}
                  <StatusBadge status={link.isActive ? 'ACTIVE' : 'INACTIVE'} />
                  {typeof link.priceOnMarketplace === 'number' && (
                    <span className="text-xs font-medium text-slate-600">
                      {formatCurrency(link.priceOnMarketplace)}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500">
                  <span className="font-medium text-slate-700">Button:</span> {link.buttonText} ·
                  <a
                    href={link.affiliateUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 truncate text-brand-600 hover:underline"
                  >
                    {link.affiliateUrl} <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </p>
                {link.lastPriceCheckedAt && (
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                    <span>Checked {formatDateTime(link.lastPriceCheckedAt)}</span>
                    {link.lastPriceSyncStatus && link.lastPriceSyncStatus !== 'OK' && (
                      <span
                        className="rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-700"
                        title={link.lastPriceSyncMessage || ''}
                      >
                        {link.lastPriceSyncStatus.replace(/_/g, ' ')}
                      </span>
                    )}
                    {link.lastPriceSyncStatus === 'OK' && (
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
                        SYNCED
                      </span>
                    )}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {isPersisted && link._id && (
                  <button
                    type="button"
                    disabled={checkingId === link._id}
                    onClick={() => refreshPriceMutation.mutate(link._id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    title="Check live price from product link"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${checkingId === link._id ? 'animate-spin' : ''}`}
                    />
                    {checkingId === link._id ? 'Checking...' : 'Check Price'}
                  </button>
                )}
                {!link.isPrimary && (
                  <button
                    type="button"
                    onClick={() => handleTogglePrimary(link, idx)}
                    className="rounded-lg px-2 py-1 text-[11px] font-medium text-brand-700 hover:bg-brand-50"
                  >
                    Make primary
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleToggleActive(link, idx)}
                  className="rounded-lg px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                >
                  {link.isActive ? 'Disable' : 'Enable'}
                </button>
                <button
                  type="button"
                  onClick={() => handleEdit(link, idx)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-600"
                  title="Edit link"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(link, idx)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                  title="Delete link"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
