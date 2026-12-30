import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { ProductCard } from '../../components/products/ProductCard';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { wishlistService } from '../../services/wishlistService';
import { getErrorMessage } from '../../services/api';
import { CUSTOMER_NAV_ITEMS } from './navItems';

export const CustomerRecentlyViewedPage = () => {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['customer-recently-viewed'],
    queryFn: wishlistService.getRecentlyViewed,
  });

  const clearMutation = useMutation({
    mutationFn: wishlistService.clearRecentlyViewed,
    onSuccess: () => {
      toast.success('History cleared');
      queryClient.invalidateQueries({ queryKey: ['customer-recently-viewed'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const products = data?.data?.products || [];

  return (
    <DashboardLayout
      title="Recently Viewed"
      subtitle="Products you recently visited while browsing"
      badgeLabel="Customer Account"
      navItems={CUSTOMER_NAV_ITEMS}
      theme="customer"
    >
      <div className="space-y-4">
        {products.length > 0 && (
          <div className="flex justify-end">
            <button
              type="button"
              disabled={clearMutation.isPending}
              onClick={() => clearMutation.mutate()}
              className="btn-secondary py-1.5 text-xs"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear History
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <Spinner size="lg" label="Loading history..." />
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No recently viewed products"
            description="Products you open will automatically appear here."
            action={
              <Link to="/products" className="btn-primary py-2">
                Explore Products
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
      </div>
    </DashboardLayout>
  );
};
