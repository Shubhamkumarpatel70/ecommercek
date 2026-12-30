import { Link } from 'react-router-dom';
import { ExternalLink, Heart, Package } from 'lucide-react';
import { formatCurrency } from '../../utils/format';
import { useWishlist } from '../../hooks/useWishlist';

export const ProductCard = ({
  product,
  isWishlisted: isWishlistedProp,
  onToggleWishlist: onToggleWishlistProp,
}) => {
  const { isWishlisted: ctxIsWishlisted, toggleWishlist: ctxToggleWishlist } = useWishlist();
  const isWishlisted =
    isWishlistedProp !== undefined ? isWishlistedProp : ctxIsWishlisted(product?._id);
  const onToggleWishlist = onToggleWishlistProp || ctxToggleWishlist;
  const primaryImg =
    product?.images?.find((img) => img.isPrimary)?.url || product?.images?.[0]?.url || '';
  const hasRealDiscount =
    typeof product?.regularPrice === 'number' &&
    typeof product?.currentPrice === 'number' &&
    product.regularPrice > product.currentPrice &&
    product.discountPercentage > 0;

  const link = product?.primaryAffiliateLink;
  const affiliateHref = link?._id ? `/go/${link._id}` : null;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card-hover">
      {/* Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-50 p-2">
        <Link to={`/product/${product.slug}`} className="block h-full w-full overflow-hidden rounded-md bg-white">
          {primaryImg ? (
            <img
              src={primaryImg}
              alt={product.title}
              loading="lazy"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-300">
              <Package className="h-10 w-10" />
            </div>
          )}
        </Link>

        {hasRealDiscount && (
          <span className="absolute left-3.5 top-3.5 rounded bg-deal-red px-2 py-0.5 text-[11px] font-bold tracking-wide text-white shadow-sm">
            -{product.discountPercentage}% OFF
          </span>
        )}

        {onToggleWishlist && (
          <button
            type="button"
            onClick={() => onToggleWishlist(product)}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full border bg-white/95 shadow-sm transition hover:scale-105 ${
              isWishlisted ? 'border-rose-200 text-rose-600' : 'border-slate-200 text-slate-500 hover:text-rose-600'
            }`}
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-rose-500' : ''}`} />
          </button>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col px-4 pb-4 pt-2">
        <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500">
          <span className="truncate uppercase tracking-wide text-brand-700">
            {product.brand?.name || product.category?.name || 'Deal'}
          </span>
          {product.category?.name && product.brand?.name && (
            <span className="truncate text-slate-400">{product.category.name}</span>
          )}
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="line-clamp-2 text-sm font-semibold leading-snug text-navy-900 transition group-hover:text-brand-700"
        >
          {product.title}
        </Link>

        {/* Price Block — Amazon/Flipkart style */}
        <div className="mt-3 space-y-1">
          <div className="flex flex-wrap items-baseline gap-2">
            {typeof product.currentPrice === 'number' ? (
              <span className="text-lg font-extrabold tracking-tight text-navy-900">
                {formatCurrency(product.currentPrice, product.currency)}
              </span>
            ) : (
              <span className="text-xs font-medium text-slate-500">Check store for price</span>
            )}
            {hasRealDiscount && (
              <>
                <span className="text-xs text-slate-400 line-through">
                  {formatCurrency(product.regularPrice, product.currency)}
                </span>
                <span className="text-xs font-bold text-deal-green">
                  Save {product.discountPercentage}%
                </span>
              </>
            )}
          </div>
          {product.bestMarketplace && typeof product.currentPrice === 'number' && (
            <p className="text-[11px] font-semibold text-deal-green">
              {product.storeCount > 1
                ? `Lowest on ${product.bestMarketplace} · ${product.storeCount} stores`
                : `Available on ${product.bestMarketplace}`}
            </p>
          )}
        </div>

        {/* Amazon-yellow & Orange Action Buttons */}
        <div className="mt-auto flex items-center gap-2 pt-4">
          <Link
            to={`/product/${product.slug}`}
            className="inline-flex flex-1 items-center justify-center rounded-full border border-amber-400 bg-deal-yellow px-3 py-2 text-xs font-bold text-navy-900 transition hover:bg-deal-yellowHover"
          >
            Details
          </Link>
          {affiliateHref ? (
            <a
              href={affiliateHref}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-brand-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-700"
            >
              <span className="truncate">{link.marketplaceName || 'Buy'}</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
};
