import { Clock, Heart, LayoutDashboard, Settings, User } from 'lucide-react';

export const CUSTOMER_NAV_ITEMS = [
  { to: '/account', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/account/profile', label: 'My Profile', icon: User },
  { to: '/account/wishlist', label: 'Saved Wishlist', icon: Heart },
  { to: '/account/recently-viewed', label: 'Recently Viewed', icon: Clock },
  { to: '/account/settings', label: 'Account Settings', icon: Settings },
];
