import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { PERMISSIONS, ROLES } from '../utils/constants';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { GuestOnlyRoute } from '../components/auth/GuestOnlyRoute';
import { Spinner } from '../components/common/Spinner';
import { ADMIN_NAV_ITEMS } from '../pages/admin/navItems';
import { SUPER_ADMIN_NAV_ITEMS } from '../pages/superAdmin/navItems';

const lazyNamed = (importer, exportName) =>
  lazy(() => importer().then((m) => ({ default: m[exportName] })));

// Public pages
const HomePage = lazyNamed(() => import('../pages/public/HomePage'), 'HomePage');
const ProductsPage = lazyNamed(() => import('../pages/public/ProductsPage'), 'ProductsPage');
const CategoriesPage = lazyNamed(() => import('../pages/public/CategoriesPage'), 'CategoriesPage');
const ProductDetailPage = lazyNamed(
  () => import('../pages/public/ProductDetailPage'),
  'ProductDetailPage'
);
const WishlistPage = lazyNamed(() => import('../pages/public/WishlistPage'), 'WishlistPage');
const ContactPage = lazyNamed(() => import('../pages/public/ContactPage'), 'ContactPage');
const FaqPage = lazyNamed(() => import('../pages/public/FaqPage'), 'FaqPage');
const PolicyPage = lazyNamed(() => import('../pages/public/PolicyPage'), 'PolicyPage');
const UnsubscribePage = lazyNamed(
  () => import('../pages/public/UnsubscribePage'),
  'UnsubscribePage'
);
const LoginPage = lazyNamed(() => import('../pages/public/LoginPage'), 'LoginPage');
const RegisterPage = lazyNamed(() => import('../pages/public/RegisterPage'), 'RegisterPage');
const ForgotPasswordPage = lazyNamed(
  () => import('../pages/public/ForgotPasswordPage'),
  'ForgotPasswordPage'
);
const ResetPasswordPage = lazyNamed(
  () => import('../pages/public/ResetPasswordPage'),
  'ResetPasswordPage'
);
const VerifyEmailPage = lazyNamed(
  () => import('../pages/public/VerifyEmailPage'),
  'VerifyEmailPage'
);
const UnauthorizedPage = lazyNamed(
  () => import('../pages/public/UnauthorizedPage'),
  'UnauthorizedPage'
);
const NotFoundPage = lazyNamed(() => import('../pages/public/NotFoundPage'), 'NotFoundPage');

// Customer pages
const CustomerAccountPage = lazyNamed(
  () => import('../pages/customer/CustomerAccountPage'),
  'CustomerAccountPage'
);
const CustomerProfilePage = lazyNamed(
  () => import('../pages/customer/CustomerProfilePage'),
  'CustomerProfilePage'
);
const CustomerWishlistPage = lazyNamed(
  () => import('../pages/customer/CustomerWishlistPage'),
  'CustomerWishlistPage'
);
const CustomerRecentlyViewedPage = lazyNamed(
  () => import('../pages/customer/CustomerRecentlyViewedPage'),
  'CustomerRecentlyViewedPage'
);
const CustomerSettingsPage = lazyNamed(
  () => import('../pages/customer/CustomerSettingsPage'),
  'CustomerSettingsPage'
);

// Admin pages
const AdminDashboardPage = lazyNamed(
  () => import('../pages/admin/AdminDashboardPage'),
  'AdminDashboardPage'
);
const AdminProfilePage = lazyNamed(
  () => import('../pages/admin/AdminProfilePage'),
  'AdminProfilePage'
);

// Super Admin pages
const SuperAdminDashboardPage = lazyNamed(
  () => import('../pages/superAdmin/SuperAdminDashboardPage'),
  'SuperAdminDashboardPage'
);
const ManageAdminsPage = lazyNamed(
  () => import('../pages/superAdmin/ManageAdminsPage'),
  'ManageAdminsPage'
);
const PermissionsMatrixPage = lazyNamed(
  () => import('../pages/superAdmin/PermissionsMatrixPage'),
  'PermissionsMatrixPage'
);
const ManageCustomersPage = lazyNamed(
  () => import('../pages/superAdmin/ManageCustomersPage'),
  'ManageCustomersPage'
);
const ActivityLogsPage = lazyNamed(
  () => import('../pages/superAdmin/ActivityLogsPage'),
  'ActivityLogsPage'
);
const ManageBannersPage = lazyNamed(
  () => import('../pages/superAdmin/ManageBannersPage'),
  'ManageBannersPage'
);
const ManageMessagesPage = lazyNamed(
  () => import('../pages/superAdmin/ManageMessagesPage'),
  'ManageMessagesPage'
);
const ManageNewsletterPage = lazyNamed(
  () => import('../pages/superAdmin/ManageNewsletterPage'),
  'ManageNewsletterPage'
);
const WebsiteSettingsPage = lazyNamed(
  () => import('../pages/superAdmin/WebsiteSettingsPage'),
  'WebsiteSettingsPage'
);

// Shared management pages
const ManageProductsPage = lazyNamed(
  () => import('../pages/shared/ManageProductsPage'),
  'ManageProductsPage'
);
const ProductEditorPage = lazyNamed(
  () => import('../pages/shared/ProductEditorPage'),
  'ProductEditorPage'
);
const ManageCategoriesPage = lazyNamed(
  () => import('../pages/shared/ManageCategoriesPage'),
  'ManageCategoriesPage'
);
const ManageBrandsPage = lazyNamed(
  () => import('../pages/shared/ManageBrandsPage'),
  'ManageBrandsPage'
);
const AnalyticsPage = lazyNamed(() => import('../pages/shared/AnalyticsPage'), 'AnalyticsPage');

const PageLoader = () => (
  <div className="flex min-h-[60vh] items-center justify-center">
    <Spinner size="lg" label="Loading page..." />
  </div>
);

export const AppRoutes = () => {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductsPage mode="all" />} />
        <Route path="/search" element={<ProductsPage mode="search" />} />
        <Route path="/categories" element={<CategoriesPage />} />
        <Route path="/category/:slug" element={<ProductsPage mode="category" />} />
        <Route path="/brand/:slug" element={<ProductsPage mode="brand" />} />
        <Route path="/product/:slug" element={<ProductDetailPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/about" element={<PolicyPage type="about" />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy-policy" element={<PolicyPage type="privacy" />} />
        <Route path="/terms-and-conditions" element={<PolicyPage type="terms" />} />
        <Route path="/affiliate-disclosure" element={<PolicyPage type="disclosure" />} />
        <Route path="/unsubscribe" element={<UnsubscribePage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Guest-only Auth Portals */}
        <Route element={<GuestOnlyRoute />}>
          <Route path="/login" element={<LoginPage portal="customer" />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/admin/login" element={<LoginPage portal="admin" />} />
          <Route path="/super-admin/login" element={<LoginPage portal="super-admin" />} />
        </Route>

        {/* Protected Customer Routes */}
        <Route
          element={
            <ProtectedRoute
              allowedRoles={[ROLES.CUSTOMER, ROLES.ADMIN, ROLES.SUPER_ADMIN]}
              redirectTo="/login"
            />
          }
        >
          <Route path="/account" element={<CustomerAccountPage />} />
          <Route path="/account/profile" element={<CustomerProfilePage />} />
          <Route path="/account/wishlist" element={<CustomerWishlistPage />} />
          <Route path="/account/recently-viewed" element={<CustomerRecentlyViewedPage />} />
          <Route path="/account/settings" element={<CustomerSettingsPage />} />
        </Route>

        {/* Protected Admin Routes */}
        <Route
          element={
            <ProtectedRoute
              allowedRoles={[ROLES.ADMIN, ROLES.SUPER_ADMIN]}
              redirectTo="/admin/login"
            />
          }
        >
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/profile" element={<AdminProfilePage />} />

          <Route
            element={
              <ProtectedRoute
                allowedRoles={[ROLES.ADMIN, ROLES.SUPER_ADMIN]}
                anyPermissions={[
                  PERMISSIONS.PRODUCTS_CREATE,
                  PERMISSIONS.PRODUCTS_EDIT,
                  PERMISSIONS.PRODUCTS_DELETE,
                  PERMISSIONS.PRODUCTS_PUBLISH,
                ]}
                redirectTo="/admin/login"
              />
            }
          >
            <Route
              path="/admin/products"
              element={
                <ManageProductsPage
                  basePath="/admin/products"
                  navItems={ADMIN_NAV_ITEMS}
                  badgeLabel="Administrator"
                  theme="admin"
                />
              }
            />
          </Route>

          <Route
            element={
              <ProtectedRoute
                allowedRoles={[ROLES.ADMIN, ROLES.SUPER_ADMIN]}
                requiredPermissions={[PERMISSIONS.PRODUCTS_CREATE]}
                redirectTo="/admin/login"
              />
            }
          >
            <Route
              path="/admin/products/create"
              element={
                <ProductEditorPage
                  basePath="/admin/products"
                  navItems={ADMIN_NAV_ITEMS}
                  badgeLabel="Administrator"
                  theme="admin"
                />
              }
            />
          </Route>

          <Route
            element={
              <ProtectedRoute
                allowedRoles={[ROLES.ADMIN, ROLES.SUPER_ADMIN]}
                requiredPermissions={[PERMISSIONS.PRODUCTS_EDIT]}
                redirectTo="/admin/login"
              />
            }
          >
            <Route
              path="/admin/products/edit/:id"
              element={
                <ProductEditorPage
                  basePath="/admin/products"
                  navItems={ADMIN_NAV_ITEMS}
                  badgeLabel="Administrator"
                  theme="admin"
                />
              }
            />
          </Route>

          <Route
            element={
              <ProtectedRoute
                allowedRoles={[ROLES.ADMIN, ROLES.SUPER_ADMIN]}
                requiredPermissions={[PERMISSIONS.CATEGORIES_MANAGE]}
                redirectTo="/admin/login"
              />
            }
          >
            <Route
              path="/admin/categories"
              element={
                <ManageCategoriesPage
                  navItems={ADMIN_NAV_ITEMS}
                  badgeLabel="Administrator"
                  theme="admin"
                />
              }
            />
          </Route>

          <Route
            element={
              <ProtectedRoute
                allowedRoles={[ROLES.ADMIN, ROLES.SUPER_ADMIN]}
                requiredPermissions={[PERMISSIONS.BRANDS_MANAGE]}
                redirectTo="/admin/login"
              />
            }
          >
            <Route
              path="/admin/brands"
              element={
                <ManageBrandsPage
                  navItems={ADMIN_NAV_ITEMS}
                  badgeLabel="Administrator"
                  theme="admin"
                />
              }
            />
          </Route>

          <Route
            element={
              <ProtectedRoute
                allowedRoles={[ROLES.ADMIN, ROLES.SUPER_ADMIN]}
                requiredPermissions={[PERMISSIONS.ANALYTICS_VIEW]}
                redirectTo="/admin/login"
              />
            }
          >
            <Route
              path="/admin/analytics"
              element={
                <AnalyticsPage
                  navItems={ADMIN_NAV_ITEMS}
                  badgeLabel="Administrator"
                  theme="admin"
                />
              }
            />
          </Route>
        </Route>

        {/* Protected Super Admin Routes */}
        <Route
          element={
            <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]} redirectTo="/super-admin/login" />
          }
        >
          <Route path="/super-admin/dashboard" element={<SuperAdminDashboardPage />} />
          <Route
            path="/super-admin/products"
            element={
              <ManageProductsPage
                basePath="/super-admin/products"
                navItems={SUPER_ADMIN_NAV_ITEMS}
                badgeLabel="Super Admin"
                theme="super-admin"
              />
            }
          />
          <Route
            path="/super-admin/products/create"
            element={
              <ProductEditorPage
                basePath="/super-admin/products"
                navItems={SUPER_ADMIN_NAV_ITEMS}
                badgeLabel="Super Admin"
                theme="super-admin"
              />
            }
          />
          <Route
            path="/super-admin/products/edit/:id"
            element={
              <ProductEditorPage
                basePath="/super-admin/products"
                navItems={SUPER_ADMIN_NAV_ITEMS}
                badgeLabel="Super Admin"
                theme="super-admin"
              />
            }
          />
          <Route
            path="/super-admin/categories"
            element={
              <ManageCategoriesPage
                navItems={SUPER_ADMIN_NAV_ITEMS}
                badgeLabel="Super Admin"
                theme="super-admin"
              />
            }
          />
          <Route
            path="/super-admin/brands"
            element={
              <ManageBrandsPage
                navItems={SUPER_ADMIN_NAV_ITEMS}
                badgeLabel="Super Admin"
                theme="super-admin"
              />
            }
          />
          <Route path="/super-admin/admins" element={<ManageAdminsPage />} />
          <Route path="/super-admin/permissions" element={<PermissionsMatrixPage />} />
          <Route path="/super-admin/customers" element={<ManageCustomersPage />} />
          <Route path="/super-admin/activity-logs" element={<ActivityLogsPage />} />
          <Route
            path="/super-admin/analytics"
            element={
              <AnalyticsPage
                navItems={SUPER_ADMIN_NAV_ITEMS}
                badgeLabel="Super Admin"
                theme="super-admin"
              />
            }
          />
          <Route path="/super-admin/banners" element={<ManageBannersPage />} />
          <Route path="/super-admin/messages" element={<ManageMessagesPage />} />
          <Route path="/super-admin/newsletter" element={<ManageNewsletterPage />} />
          <Route path="/super-admin/settings" element={<WebsiteSettingsPage />} />
        </Route>

        {/* Fallback 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
};
