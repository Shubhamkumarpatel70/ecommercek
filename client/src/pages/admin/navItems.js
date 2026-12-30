import {
  BarChart3,
  FolderTree,
  LayoutDashboard,
  Package,
  PlusCircle,
  Tag,
  User,
} from 'lucide-react';

export const ADMIN_NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/products/create', label: 'Add Product', icon: PlusCircle },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/brands', label: 'Brands', icon: Tag },
  { to: '/admin/profile', label: 'My Profile', icon: User },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
];
