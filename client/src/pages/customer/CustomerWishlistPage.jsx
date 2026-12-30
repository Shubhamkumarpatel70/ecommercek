import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Heart, ShoppingBag } from 'lucide-react';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { ProductCard } from '../../components/products/ProductCard';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { useWishlist } from '../../hooks/useWishlist';
import { wishlistService } from '../../services/wishlistService';
import { CUSTOMER_NAV_ITEMS } from './navItems';

export const CustomerWishlistPage = () => {
  const { wishlistIds } = useWishlist();

  const { data, isLoading } = useQuery({
    queryKey: ['wishlist-products', wishlistIds],
    queryFn: wishlistService.get,
  });

  const products = data?.data?.products || [];

  return (
    <DashboardLayout
      title="Saved Wishlist"
      subtitle="Products you have saved to compare or revisit later"
      badgeLabel="Customer Account"
      navItems={CUSTOMER_NAV_ITEMS}
      theme="customer"
    >
      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <Spinner size="lg" label="Loading saved products..." />
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No saved products yet"
          description="Explore our catalog and click the heart icon to save items here."
          action={
            <Link to="/products" className="btn-primary py-2">
              <ShoppingBag className="h-4 w-4" />
              Browse Products
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
