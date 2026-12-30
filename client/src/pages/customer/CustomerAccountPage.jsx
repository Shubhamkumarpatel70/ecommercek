import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, Heart, Mail, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { StatCard } from '../../components/dashboard/StatCard';
import { useAuth } from '../../hooks/useAuth';
import { useWishlist } from '../../hooks/useWishlist';
import { authService } from '../../services/authService';
import { wishlistService } from '../../services/wishlistService';
import { getErrorMessage } from '../../services/api';
import { CUSTOMER_NAV_ITEMS } from './navItems';

export const CustomerAccountPage = () => {
  const { user } = useAuth();
  const { wishlistCount } = useWishlist();

  const { data: recentData } = useQuery({
    queryKey: ['customer-recently-viewed'],
    queryFn: wishlistService.getRecentlyViewed,
  });

  const recentCount = recentData?.data?.products?.length || 0;

  const handleResendVerification = async () => {
    try {
      const res = await authService.resendVerification();
      toast.success(res.message || 'Verification email sent');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title={`Welcome, ${user?.name || 'Member'}`}
      subtitle="Manage your profile, saved wishlist, and recently viewed products"
      badgeLabel="Customer Account"
      navItems={CUSTOMER_NAV_ITEMS}
      theme="customer"
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard icon={Heart} label="Saved Wishlist" value={wishlistCount} tone="blue" />
          <StatCard icon={Clock} label="Recently Viewed" value={recentCount} tone="navy" />
          <StatCard
            icon={user?.isVerified ? CheckCircle2 : Mail}
            label="Email Status"
            value={user?.isVerified ? 'Verified' : 'Pending'}
            tone={user?.isVerified ? 'green' : 'amber'}
          />
        </div>

        {!user?.isVerified && (
          <div className="card flex flex-wrap items-center justify-between gap-4 border-amber-200 bg-amber-50 p-5">
            <div className="flex items-center gap-3 text-sm text-amber-900">
              <Mail className="h-5 w-5 shrink-0 text-amber-600" />
              <span>Please verify your email address ({user?.email}) to secure your account.</span>
            </div>
            <button
              type="button"
              onClick={handleResendVerification}
              className="btn-secondary py-1.5 text-xs"
            >
              Resend Verification Email
            </button>
          </div>
        )}

        <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <h2 className="text-base font-bold text-navy-900">Discover New Deals</h2>
            <p className="mt-1 text-sm text-slate-600">
              Browse curated products across Amazon, Flipkart, and official brand stores.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/account/wishlist" className="btn-secondary py-2">
              <Heart className="h-4 w-4 text-rose-500" />
              View Wishlist
            </Link>
            <Link to="/products" className="btn-primary py-2">
              <ShoppingBag className="h-4 w-4" />
              Browse Catalog
            </Link>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
