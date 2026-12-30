import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Heart, ShoppingBag } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { ProductCard } from '../../components/products/ProductCard';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { useAuth } from '../../hooks/useAuth';
import { useWishlist } from '../../hooks/useWishlist';
import { publicService } from '../../services/publicService';
import { wishlistService } from '../../services/wishlistService';

export const WishlistPage = () => {
  const { isAuthenticated } = useAuth();
  const { wishlistIds } = useWishlist();

  const { data: authData, isLoading: authLoading } = useQuery({
    queryKey: ['wishlist-products', wishlistIds],
    queryFn: wishlistService.get,
    enabled: isAuthenticated,
  });

  const { data: guestData, isLoading: guestLoading } = useQuery({
    queryKey: ['guest-wishlist-products', wishlistIds],
    queryFn: () => publicService.getProductsByIds(wishlistIds),
    enabled: !isAuthenticated && wishlistIds.length > 0,
  });

  const isLoading = isAuthenticated ? authLoading : guestLoading;
  const products = isAuthenticated
    ? authData?.data?.products || []
    : guestData?.data?.products || [];

  return (
    <PublicLayout>
      <div className="bg-slate-50 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight text-navy-900">
            <Heart className="h-7 w-7 text-rose-500" />
            My Wishlist
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAuthenticated
              ? 'Your saved products synced securely with your account.'
              : 'Saved locally in your browser. Sign in to sync your wishlist across devices.'}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {!isAuthenticated && wishlistIds.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50 px-5 py-3.5 text-sm text-brand-900">
            <span>Sign in or create a free account to keep your wishlist saved permanently.</span>
            <Link to="/login" className="btn-primary py-1.5 text-xs">
              Sign In to Sync
            </Link>
          </div>
        )}

        {isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <Spinner size="lg" label="Loading wishlist..." />
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Your wishlist is empty"
            description="Tap the heart icon on any product to save it here for later comparison."
            action={
              <Link to="/products" className="btn-primary py-2">
                <ShoppingBag className="h-4 w-4" />
                Browse Products
              </Link>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
};
