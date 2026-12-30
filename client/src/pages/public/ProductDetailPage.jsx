import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, ExternalLink, Heart, Info, Package, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { ProductCard } from '../../components/products/ProductCard';
import { Spinner } from '../../components/common/Spinner';
import { publicService } from '../../services/publicService';
import { useWishlist } from '../../hooks/useWishlist';
import { formatCurrency } from '../../utils/format';

export const ProductDetailPage = () => {
  const { slug } = useParams();
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const { isWishlisted, toggleWishlist } = useWishlist();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-product', slug],
    queryFn: () => publicService.getProductBySlug(slug),
  });

  const payload = data?.data;
  const product = payload?.product;
  const links = payload?.affiliateLinks || [];
  const related = payload?.relatedProducts || [];
  const disclosure = payload?.affiliateDisclosure;

  const images = product?.images || [];
  const activeImg = images[activeImageIdx]?.url || images[0]?.url || '';
  const hasRealDiscount =
    typeof product?.regularPrice === 'number' &&
    typeof product?.currentPrice === 'number' &&
    product.regularPrice > product.currentPrice &&
    product.discountPercentage > 0;

  return (
    <PublicLayout>
      {isLoading ? (
        <div className="flex min-h-[60vh] items-center justify-center">
          <Spinner size="lg" label="Loading product details..." />
        </div>
      ) : isError || !product ? (
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <Package className="mx-auto h-12 w-12 text-slate-300" />
          <h1 className="mt-4 text-2xl font-bold text-navy-900">Product Not Found</h1>
          <p className="mt-2 text-sm text-slate-600">
            This product may have been unpublished or removed.
          </p>
          <Link to="/products" className="btn-primary mt-6">
            Browse All Products
          </Link>
        </div>
      ) : (
        <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 lg:px-8">
          {/* Breadcrumbs */}
          <nav className="mb-4 text-xs text-slate-600">
            <Link to="/" className="hover:text-brand-700 hover:underline">Home</Link>
            {product.category && (
              <>
                {' › '}
                <Link to={`/category/${product.category.slug}`} className="hover:text-brand-700 hover:underline">
                  {product.category.name}
                </Link>
              </>
            )}
            {' › '}
            <span className="font-medium text-navy-900">{product.title}</span>
          </nav>

          {/* Main Grid in crisp white marketplace card */}
          <div className="card grid gap-8 p-4 sm:p-6 lg:grid-cols-2 lg:p-8">
            {/* Image Gallery */}
            <div className="space-y-4">
              <div className="card overflow-hidden bg-slate-50">
                <div className="aspect-square w-full overflow-hidden">
                  {activeImg ? (
                    <img
                      src={activeImg}
                      alt={product.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-300">
                      <Package className="h-16 w-16" />
                    </div>
                  )}
                </div>
              </div>
              {images.length > 1 && (
                <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
                  {images.map((img, idx) => (
                    <button
                      key={`${img.url}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={`aspect-square overflow-hidden rounded-lg border transition ${
                        idx === activeImageIdx
                          ? 'border-brand-600 ring-2 ring-brand-500/30'
                          : 'border-slate-200 hover:border-brand-300'
                      }`}
                    >
                      <img src={img.url} alt={img.alt || product.title} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Info & Affiliate CTAs */}
            <div className="space-y-6">
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                  {product.brand && (
                    <Link
                      to={`/brand/${product.brand.slug}`}
                      className="rounded-full bg-brand-50 px-3 py-1 font-semibold text-brand-700 hover:bg-brand-100"
                    >
                      {product.brand.name}
                    </Link>
                  )}
                  {product.category && (
                    <Link
                      to={`/category/${product.category.slug}`}
                      className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-600 hover:bg-slate-200"
                    >
                      {product.category.name}
                    </Link>
                  )}
                </div>
                <h1 className="text-2xl font-bold leading-snug text-navy-900 sm:text-3xl">
                  {product.title}
                </h1>
                {product.shortDescription && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {product.shortDescription}
                  </p>
                )}
              </div>

              {/* Price Box — Amazon/Flipkart Deal Style */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  {hasRealDiscount && (
                    <span className="text-2xl font-light text-deal-red">
                      -{product.discountPercentage}%
                    </span>
                  )}
                  {typeof product.currentPrice === 'number' ? (
                    <span className="text-3xl font-extrabold tracking-tight text-navy-900">
                      {formatCurrency(product.currentPrice, product.currency)}
                    </span>
                  ) : (
                    <span className="text-lg font-semibold text-navy-900">
                      Check marketplace for current price
                    </span>
                  )}
                </div>
                {hasRealDiscount && (
                  <p className="mt-1 text-xs text-slate-500">
                    M.R.P.:{' '}
                    <span className="line-through">
                      {formatCurrency(product.regularPrice, product.currency)}
                    </span>{' '}
                    <span className="ml-2 font-bold text-deal-green">
                      Save {formatCurrency(product.regularPrice - product.currentPrice, product.currency)}
                    </span>
                  </p>
                )}
                <p className="mt-2 text-xs text-slate-600">
                  {product.bestMarketplace && typeof product.currentPrice === 'number'
                    ? `Lowest listed offer on ${product.bestMarketplace}. Final price and stock are verified on the destination store.`
                    : 'Prices and stock availability are verified and fulfilled on the destination store.'}
                </p>
              </div>

              {/* Multiple Marketplace Affiliate Buttons */}
              <div className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Available Marketplace Offers
                </h2>
                {links.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-300 p-4 text-xs text-slate-500">
                    No active marketplace links are attached to this product yet.
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {links.map((link) => {
                      const isLowest =
                        links.length > 1 &&
                        product.lowestLinkId &&
                        String(link._id) === String(product.lowestLinkId);
                      return (
                        <a
                          key={link._id}
                          href={`/go/${link._id}`}
                          target="_blank"
                          rel="noopener noreferrer sponsored"
                          className={`relative flex items-center justify-between gap-3 rounded-full px-5 py-3 text-sm font-bold shadow-sm transition ${
                            isLowest
                              ? 'bg-brand-600 text-white hover:bg-brand-700'
                              : link.isPrimary
                                ? 'border border-amber-400 bg-deal-yellow text-navy-900 hover:bg-deal-yellowHover'
                                : 'border border-slate-300 bg-white text-navy-900 hover:border-brand-400 hover:bg-brand-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="flex items-center gap-2 truncate">
                              <span className="truncate">
                                {link.buttonText || `Buy on ${link.marketplaceName}`}
                              </span>
                              {isLowest && (
                                <span className="shrink-0 rounded bg-deal-yellow px-1.5 py-0.5 text-[10px] font-extrabold text-navy-900">
                                  LOWEST
                                </span>
                              )}
                            </span>
                            {typeof link.priceOnMarketplace === 'number' && (
                              <span
                                className={`block text-xs font-medium ${
                                  isLowest ? 'text-brand-100' : 'text-slate-600'
                                }`}
                              >
                                {formatCurrency(link.priceOnMarketplace, product.currency)}
                              </span>
                            )}
                          </div>
                          <ExternalLink className="h-4 w-4 shrink-0" />
                        </a>
                      );
                    })}
                  </div>
                )}

                {/* Affiliate Disclosure + Save to Wishlist */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition ${
                      isWishlisted(product._id)
                        ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-brand-400 hover:bg-slate-50'
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${isWishlisted(product._id) ? 'fill-rose-500 text-rose-500' : ''}`}
                    />
                    {isWishlisted(product._id) ? 'Saved in Wishlist' : 'Add to Wishlist'}
                  </button>
                </div>

                <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                  <p>{disclosure}</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Redirects securely to the verified external marketplace for checkout.</span>
                </div>
              </div>

              {/* Highlights */}
              {(product.highlights || []).length > 0 && (
                <div className="border-t border-slate-200 pt-5">
                  <h2 className="mb-3 text-sm font-bold text-navy-900">Key Highlights</h2>
                  <ul className="space-y-2">
                    {product.highlights.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Description & Specifications */}
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="card p-6 lg:col-span-2">
              <h2 className="mb-3 text-lg font-bold text-navy-900">Product Overview</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {product.description || product.shortDescription || 'No detailed description provided.'}
              </p>
              {(product.tags || []).length > 0 && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {product.tags.map((tag) => (
                    <Link
                      key={tag}
                      to={`/products?search=${encodeURIComponent(tag)}`}
                      className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-brand-50 hover:text-brand-700"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="card overflow-hidden">
              <div className="border-b border-slate-200 px-6 py-4">
                <h2 className="text-base font-bold text-navy-900">Specifications</h2>
              </div>
              {(product.specifications || []).length === 0 ? (
                <p className="p-6 text-xs text-slate-500">No specifications listed yet.</p>
              ) : (
                <dl className="divide-y divide-slate-100 text-sm">
                  {product.specifications.map((spec, idx) => (
                    <div key={idx} className="grid grid-cols-2 gap-3 px-6 py-3">
                      <dt className="font-medium text-slate-500">{spec.label}</dt>
                      <dd className="text-right font-medium text-navy-900">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>

          {/* Related Products */}
          {related.length > 0 && (
            <section className="card mt-6 p-5 sm:p-6">
              <h2 className="mb-4 text-lg font-extrabold text-navy-900">Customers Also Viewed</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {related.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </PublicLayout>
  );
};
