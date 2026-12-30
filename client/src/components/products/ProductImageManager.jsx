import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Star,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { toast } from 'sonner';
import { mediaService } from '../../services/mediaService';
import { getErrorMessage } from '../../services/api';
import { Spinner } from '../common/Spinner';

export const ProductImageManager = ({ images = [], onChange, productTitle = '' }) => {
  const fileInputRef = useRef(null);
  const [urlInput, setUrlInput] = useState('');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const { data: statusData } = useQuery({
    queryKey: ['media-status'],
    queryFn: mediaService.status,
    staleTime: 5 * 60 * 1000,
  });

  const cloudinaryReady = statusData?.data?.cloudinaryConfigured ?? false;

  const appendImages = (newItems) => {
    const merged = [...images, ...newItems].map((img, idx) => ({
      ...img,
      sortOrder: idx,
    }));
    if (merged.length > 0 && !merged.some((img) => img.isPrimary)) {
      merged[0].isPrimary = true;
    }
    onChange(merged);
  };

  const handleFiles = async (fileList) => {
    if (!fileList || fileList.length === 0) return;
    const validFiles = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (validFiles.length === 0) {
      toast.error('Please select image files (JPEG, PNG, WebP, or GIF)');
      return;
    }

    setUploading(true);
    try {
      const res = await mediaService.uploadMultiple(validFiles);
      const uploaded = (res.data?.images || []).map((img, idx) => ({
        url: img.url,
        publicId: img.publicId,
        alt: productTitle || 'Product image',
        isPrimary: images.length === 0 && idx === 0,
        sortOrder: images.length + idx,
      }));
      appendImages(uploaded);
      toast.success(`${uploaded.length} image(s) uploaded to Cloudinary`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Image upload failed'));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddByUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\/.+/i.test(trimmed)) {
      toast.error('Enter a valid http or https image URL');
      return;
    }
    appendImages([
      {
        url: trimmed,
        publicId: '',
        alt: productTitle || 'Product image',
        isPrimary: images.length === 0,
        sortOrder: images.length,
      },
    ]);
    setUrlInput('');
  };

  const setPrimary = (idx) => {
    onChange(images.map((img, i) => ({ ...img, isPrimary: i === idx })));
  };

  const moveImage = (idx, direction) => {
    const target = idx + direction;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const temp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = temp;
    onChange(copy.map((img, i) => ({ ...img, sortOrder: i })));
  };

  const removeImage = async (idx) => {
    const item = images[idx];
    const next = images.filter((_, i) => i !== idx);
    if (next.length > 0 && !next.some((img) => img.isPrimary)) {
      next[0] = { ...next[0], isPrimary: true };
    }
    onChange(next.map((img, i) => ({ ...img, sortOrder: i })));

    if (item?.publicId) {
      mediaService.deleteImage(item.publicId).catch(() => {});
    }
  };

  return (
    <div className="card space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-navy-900">Product Images</h2>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
            cloudinaryReady
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}
        >
          {cloudinaryReady ? 'Cloudinary Connected' : 'Cloudinary Not Configured'}
        </span>
      </div>

      {/* Method 1: Drag & Drop Device Upload */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => !uploading && fileInputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
          dragging
            ? 'border-brand-600 bg-brand-50'
            : 'border-slate-300 bg-slate-50/70 hover:border-brand-400 hover:bg-brand-50/40'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        {uploading ? (
          <Spinner size="md" label="Uploading to Cloudinary..." />
        ) : (
          <>
            <UploadCloud className="h-8 w-8 text-brand-600" />
            <p className="mt-2 text-sm font-medium text-navy-900">
              Drag &amp; drop product images here, or click to browse
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Method 1: Local device upload (JPEG, PNG, WebP, GIF · max 5 MB each · up to 10 files)
            </p>
          </>
        )}
      </div>

      {!cloudinaryReady && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Add Cloudinary credentials in <code className="font-mono">server/.env</code> to enable
            device uploads, or use Method 2 (Image URL) below.
          </span>
        </div>
      )}

      {/* Method 2: Image URL */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="url"
          className="input-field"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="Method 2: Paste image URL (https://...)"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddByUrl();
            }
          }}
        />
        <button type="button" onClick={handleAddByUrl} className="btn-secondary shrink-0 py-2">
          <ImagePlus className="h-4 w-4" />
          Add URL
        </button>
      </div>

      {/* Preview Gallery with Reorder + Primary + Delete */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {images.map((img, idx) => (
            <div
              key={`${img.url}-${idx}`}
              className={`group overflow-hidden rounded-lg border bg-white ${
                img.isPrimary ? 'border-brand-600 ring-2 ring-brand-500/20' : 'border-slate-200'
              }`}
            >
              <div className="relative h-28 bg-slate-100">
                <img
                  src={img.url}
                  alt={img.alt || 'Product preview'}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.opacity = '0.3';
                  }}
                />
                {img.isPrimary && (
                  <span className="absolute left-1.5 top-1.5 rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    Primary
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-1 bg-slate-50 px-1.5 py-1.5">
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveImage(idx, -1)}
                    title="Move left"
                    className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                  >
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === images.length - 1}
                    onClick={() => moveImage(idx, 1)}
                    title="Move right"
                    className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                  >
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => setPrimary(idx)}
                    title="Set as primary image"
                    className={`rounded p-1 ${
                      img.isPrimary ? 'text-brand-600' : 'text-slate-400 hover:text-brand-600'
                    }`}
                  >
                    <Star className={`h-3.5 w-3.5 ${img.isPrimary ? 'fill-brand-600' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    title="Remove image"
                    className="rounded p-1 text-slate-400 hover:text-red-600"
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
  );
};
