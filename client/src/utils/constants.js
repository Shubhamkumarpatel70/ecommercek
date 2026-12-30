export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  CUSTOMER: 'CUSTOMER',
};

export const PERMISSIONS = {
  PRODUCTS_CREATE: 'products.create',
  PRODUCTS_EDIT: 'products.edit',
  PRODUCTS_DELETE: 'products.delete',
  PRODUCTS_PUBLISH: 'products.publish',
  CATEGORIES_MANAGE: 'categories.manage',
  BRANDS_MANAGE: 'brands.manage',
  BANNERS_MANAGE: 'banners.manage',
  CUSTOMERS_VIEW: 'customers.view',
  ANALYTICS_VIEW: 'analytics.view',
  MESSAGES_MANAGE: 'messages.manage',
  NEWSLETTER_MANAGE: 'newsletter.manage',
  SETTINGS_MANAGE: 'settings.manage',
};

export const APP_NAME = import.meta.env.VITE_APP_NAME || 'FindWise Deals';
