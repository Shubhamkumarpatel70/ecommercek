import { useMemo, useState } from 'react';
import { Globe, Info, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../hooks/useAuth';
import { productService } from '../../services/productService';
import { getErrorMessage } from '../../services/api';
import { PERMISSIONS, ROLES } from '../../utils/constants';
import { Spinner } from '../common/Spinner';
import { ProductImageManager } from './ProductImageManager';

const slugify = (text = '') =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/['"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);

export const ProductForm = ({
  initialData = null,
  categories = [],
  brands = [],
  onSubmit,
  isSubmitting = false,
  submitLabel = 'Save Product',
  onCancel,
  onSuggestedAffiliateLink = null,
  affiliateLinksSlot = null,
}) => {
  const { user, hasPermission } = useAuth();
  const isSuperAdmin = user?.role === ROLES.SUPER_ADMIN;
  const canPublish = isSuperAdmin || hasPermission(PERMISSIONS.PRODUCTS_PUBLISH);

  const [title, setTitle] = useState(initialData?.title || '');
  const [slug, setSlug] = useState(initialData?.slug || '');
  const [shortDescription, setShortDescription] = useState(initialData?.shortDescription || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [category, setCategory] = useState(
    initialData?.category?._id || initialData?.category || ''
  );
  const [subcategory, setSubcategory] = useState(
    initialData?.subcategory?._id || initialData?.subcategory || ''
  );
  const [brand, setBrand] = useState(initialData?.brand?._id || initialData?.brand || '');
  const [tagsText, setTagsText] = useState((initialData?.tags || []).join(', '));
  const [currency, setCurrency] = useState(initialData?.currency || 'INR');
  const [regularPrice, setRegularPrice] = useState(
    initialData?.regularPrice ?? ''
  );
  const [currentPrice, setCurrentPrice] = useState(
    initialData?.currentPrice ?? ''
  );
  const [isAvailable, setIsAvailable] = useState(initialData?.isAvailable ?? true);
  const [isFeatured, setIsFeatured] = useState(Boolean(initialData?.isFeatured));
  const [status, setStatus] = useState(initialData?.status || 'DRAFT');
  const [highlights, setHighlights] = useState(
    initialData?.highlights?.length ? initialData.highlights : ['']
  );
  const [specifications, setSpecifications] = useState(
    initialData?.specifications?.length ? initialData.specifications : [{ label: '', value: '' }]
  );
  const [images, setImages] = useState(initialData?.images || []);
  const [importUrl, setImportUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [importNotice, setImportNotice] = useState('');
  const [seoTitle, setSeoTitle] = useState(initialData?.seo?.title || '');
  const [seoDescription, setSeoDescription] = useState(initialData?.seo?.description || '');
  const [seoKeywordsText, setSeoKeywordsText] = useState(
    (initialData?.seo?.keywords || []).join(', ')
  );

  const parentCategories = useMemo(
    () => categories.filter((c) => !c.parentCategory),
    [categories]
  );

  const subcategories = useMemo(() => {
    if (!category) return [];
    return categories.filter((c) => {
      const pid = c.parentCategory?._id || c.parentCategory;
      return pid && pid.toString() === category.toString();
    });
  }, [categories, category]);

  const computedDiscount = useMemo(() => {
    const reg = Number(regularPrice);
    const cur = Number(currentPrice);
    if (regularPrice !== '' && currentPrice !== '' && Number.isFinite(reg) && Number.isFinite(cur) && reg > 0 && cur >= 0 && reg > cur) {
      return Math.round(((reg - cur) / reg) * 100);
    }
    return 0;
  }, [regularPrice, currentPrice]);

  const handleImportUrl = async () => {
    const trimmed = importUrl.trim();
    if (!trimmed) return;
    setImporting(true);
    setImportNotice('');
    try {
      const res = await productService.importUrl(trimmed);
      const info = res.data;
      if (info?.fields?.title && !title) setTitle(info.fields.title);
      if (info?.fields?.description && !description) setDescription(info.fields.description);
      if (info?.fields?.currentPrice && currentPrice === '') {
        setCurrentPrice(String(info.fields.currentPrice));
      }
      if (info?.fields?.imageUrl) {
        setImages((prev) => [
          ...prev,
          {
            url: info.fields.imageUrl,
            publicId: '',
            alt: info.fields.title || title || 'Imported product image',
            isPrimary: prev.length === 0,
            sortOrder: prev.length,
          },
        ]);
      }
      if (onSuggestedAffiliateLink && info?.productUrl) {
        onSuggestedAffiliateLink({
          marketplaceName: info.marketplaceName,
          productUrl: info.productUrl,
          suggestedButtonText: info.suggestedButtonText,
        });
      }
      setImportNotice(info?.message || res.message);
      toast.info(
        info?.imported
          ? 'Product info imported. Please review before saving.'
          : `${info?.marketplaceName || 'Store'} link detected — manual entry ready.`
      );
      setImportUrl('');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not process product URL'));
    } finally {
      setImporting(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();

    const payload = {
      title: title.trim(),
      slug: slug.trim() || slugify(title),
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      category,
      subcategory: subcategory || null,
      brand: brand || null,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      currency: currency.trim().toUpperCase() || 'INR',
      regularPrice: regularPrice === '' ? null : Number(regularPrice),
      currentPrice: currentPrice === '' ? null : Number(currentPrice),
      isAvailable,
      isFeatured: isSuperAdmin ? isFeatured : undefined,
      status,
      highlights: highlights.map((h) => h.trim()).filter(Boolean),
      specifications: specifications
        .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
        .filter((s) => s.label && s.value),
      images: images.map((img, idx) => ({
        url: img.url,
        publicId: img.publicId || '',
        alt: img.alt || title || '',
        isPrimary: Boolean(img.isPrimary),
        sortOrder: idx,
      })),
      seo: {
        title: seoTitle.trim(),
        description: seoDescription.trim(),
        keywords: seoKeywordsText
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean),
      },
    };

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6">
      {/* Method 3: Product URL Import */}
      <div className="card space-y-3 border-brand-200 bg-brand-50/40 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
              <Globe className="h-4 w-4 text-brand-600" />
              Method 3: Import from Marketplace Product URL
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Paste an Amazon, Flipkart, or store URL to detect the marketplace and prepare the
              affiliate link. Uses authorized APIs only — no unauthorized scraping.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="url"
            className="input-field bg-white"
            value={importUrl}
            onChange={(e) => setImportUrl(e.target.value)}
            placeholder="https://www.amazon.in/example-product"
          />
          <button
            type="button"
            onClick={handleImportUrl}
            disabled={importing || !importUrl.trim()}
            className="btn-primary shrink-0 py-2"
          >
            {importing ? <Spinner size="sm" /> : 'Detect / Import'}
          </button>
        </div>
        {importNotice && (
          <div className="flex items-start gap-2 rounded-lg border border-brand-200 bg-white px-3 py-2 text-xs text-slate-700">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
            <span>{importNotice}</span>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Main Column */}
        <div className="space-y-6 lg:col-span-2">
          {/* Basic Details */}
          <div className="card space-y-4 p-6">
            <h2 className="text-sm font-semibold text-navy-900">Product Information</h2>
            <div>
              <label className="label-text">Product Title *</label>
              <input
                required
                className="input-field"
                value={title}
                onChange={(e) => {
                  const next = e.target.value;
                  setTitle(next);
                  if (!initialData && !slug) setSlug(slugify(next));
                }}
                placeholder="e.g., Sony WH-1000XM5 Wireless Headphones"
              />
            </div>
            <div>
              <label className="label-text">URL Slug</label>
              <input
                className="input-field font-mono text-xs"
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                placeholder="auto-generated-from-title"
              />
            </div>
            <div>
              <label className="label-text">Short Description</label>
              <textarea
                rows={2}
                maxLength={500}
                className="input-field"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Concise summary displayed on product cards..."
              />
            </div>
            <div>
              <label className="label-text">Full Description</label>
              <textarea
                rows={5}
                className="input-field"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detailed product overview and buying considerations..."
              />
            </div>
          </div>

          {/* Product Images: Method 1 (Cloudinary Upload) + Method 2 (URL) + Gallery */}
          <ProductImageManager images={images} onChange={setImages} productTitle={title} />

          {/* Multiple Affiliate Marketplace Links Slot */}
          {affiliateLinksSlot}

          {/* Highlights & Specifications */}
          <div className="card space-y-5 p-6">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-navy-900">Product Highlights</h2>
                <button
                  type="button"
                  onClick={() => setHighlights((prev) => [...prev, ''])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Add highlight
                </button>
              </div>
              <div className="space-y-2">
                {highlights.map((val, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      className="input-field py-2"
                      value={val}
                      onChange={(e) =>
                        setHighlights((prev) => prev.map((item, i) => (i === idx ? e.target.value : item)))
                      }
                      placeholder="e.g., Up to 30 hours battery life"
                    />
                    {highlights.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setHighlights((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-navy-900">Specifications</h2>
                <button
                  type="button"
                  onClick={() => setSpecifications((prev) => [...prev, { label: '', value: '' }])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Add row
                </button>
              </div>
              <div className="space-y-2">
                {specifications.map((spec, idx) => (
                  <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
                    <input
                      className="input-field py-2"
                      value={spec.label}
                      onChange={(e) =>
                        setSpecifications((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, label: e.target.value } : s))
                        )
                      }
                      placeholder="Label (e.g., Weight)"
                    />
                    <input
                      className="input-field py-2"
                      value={spec.value}
                      onChange={(e) =>
                        setSpecifications((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, value: e.target.value } : s))
                        )
                      }
                      placeholder="Value (e.g., 250 g)"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSpecifications((prev) =>
                          prev.length > 1 ? prev.filter((_, i) => i !== idx) : [{ label: '', value: '' }]
                        )
                      }
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* SEO */}
          <div className="card space-y-4 p-6">
            <h2 className="text-sm font-semibold text-navy-900">SEO Metadata</h2>
            <div>
              <label className="label-text">SEO Title</label>
              <input
                className="input-field"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                maxLength={160}
                placeholder="Optional custom meta title"
              />
            </div>
            <div>
              <label className="label-text">SEO Description</label>
              <textarea
                rows={2}
                className="input-field"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                maxLength={320}
                placeholder="Optional meta description for search engines"
              />
            </div>
            <div>
              <label className="label-text">SEO Keywords (comma-separated)</label>
              <input
                className="input-field"
                value={seoKeywordsText}
                onChange={(e) => setSeoKeywordsText(e.target.value)}
                placeholder="wireless headphones, noise canceling"
              />
            </div>
          </div>
        </div>

        {/* Right Sidebar Column */}
        <div className="space-y-6">
          {/* Workflow Status */}
          <div className="card space-y-4 p-6">
            <h2 className="text-sm font-semibold text-navy-900">Publishing Status</h2>
            <div>
              <label className="label-text">Status</label>
              <select
                className="input-field"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="DRAFT">Draft</option>
                <option value="PENDING_APPROVAL">Pending Approval</option>
                {canPublish && <option value="PUBLISHED">Published</option>}
                {initialData && isSuperAdmin && <option value="REJECTED">Rejected</option>}
                {initialData && <option value="ARCHIVED">Archived</option>}
              </select>
              {!canPublish && (
                <p className="mt-1.5 text-[11px] text-amber-700">
                  Your account requires Super Admin approval to publish products.
                </p>
              )}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-600"
              />
              Marked as available on marketplace
            </label>

            {isSuperAdmin && (
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600"
                />
                Feature on homepage
              </label>
            )}
          </div>

          {/* Pricing */}
          <div className="card space-y-4 p-6">
            <h2 className="text-sm font-semibold text-navy-900">Pricing &amp; Discount</h2>
            <div>
              <label className="label-text">Currency</label>
              <select className="input-field" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
            <div>
              <label className="label-text">Regular / MRP Price</label>
              <input
                type="number"
                min="0"
                step="0.01"
                className="input-field"
                value={regularPrice}
                onChange={(e) => setRegularPrice(e.target.value)}
                placeholder="Leave blank if unknown"
              />
            </div>
            <div>
              <label className="label-text">Current Price</label>
              <input
                type="number"
                min="0"
                step="0.01"
                className="input-field"
                value={currentPrice}
                onChange={(e) => setCurrentPrice(e.target.value)}
                placeholder="Current listed price"
              />
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              Calculated discount:{' '}
              <strong className={computedDiscount > 0 ? 'text-emerald-700' : 'text-slate-700'}>
                {computedDiscount > 0 ? `${computedDiscount}% off` : 'None (requires Regular > Current)'}
              </strong>
            </div>
          </div>

          {/* Organization */}
          <div className="card space-y-4 p-6">
            <h2 className="text-sm font-semibold text-navy-900">Organization</h2>
            <div>
              <label className="label-text">Category *</label>
              <select
                required
                className="input-field"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setSubcategory('');
                }}
              >
                <option value="">Select category...</option>
                {parentCategories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            {subcategories.length > 0 && (
              <div>
                <label className="label-text">Subcategory</label>
                <select
                  className="input-field"
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                >
                  <option value="">None</option>
                  {subcategories.map((sub) => (
                    <option key={sub._id} value={sub._id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="label-text">Brand</label>
              <select className="input-field" value={brand} onChange={(e) => setBrand(e.target.value)}>
                <option value="">Select brand...</option>
                {brands.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Tags (comma-separated)</label>
              <input
                className="input-field"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="headphones, wireless, sony"
              />
            </div>
          </div>

          {/* Submit */}
          <div className="card flex flex-col gap-2.5 p-5">
            <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
              {isSubmitting ? <Spinner size="sm" /> : submitLabel}
            </button>
            {onCancel && (
              <button type="button" onClick={onCancel} disabled={isSubmitting} className="btn-secondary w-full">
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
};
