export const ROLES = Object.freeze({
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  CUSTOMER: 'CUSTOMER',
});

export const PERMISSIONS = Object.freeze({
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
});

export const ALL_PERMISSIONS = Object.freeze(Object.values(PERMISSIONS));

export const PRODUCT_STATUS = Object.freeze({
  DRAFT: 'DRAFT',
  PENDING_APPROVAL: 'PENDING_APPROVAL',
  PUBLISHED: 'PUBLISHED',
  REJECTED: 'REJECTED',
  ARCHIVED: 'ARCHIVED',
});

export const BANNER_PLACEMENTS = Object.freeze({
  HERO: 'HERO',
  HOME_MID: 'HOME_MID',
  HOME_BOTTOM: 'HOME_BOTTOM',
  CATEGORY_TOP: 'CATEGORY_TOP',
});

export const MESSAGE_STATUS = Object.freeze({
  NEW: 'NEW',
  READ: 'READ',
  REPLIED: 'REPLIED',
  ARCHIVED: 'ARCHIVED',
});

export const DEVICE_CATEGORIES = Object.freeze({
  MOBILE: 'MOBILE',
  TABLET: 'TABLET',
  DESKTOP: 'DESKTOP',
  OTHER: 'OTHER',
});

export const COOKIE_NAMES = Object.freeze({
  ACCESS_TOKEN: 'aff_access_token',
  REFRESH_TOKEN: 'aff_refresh_token',
});

export const TOKEN_EXPIRY_MS = Object.freeze({
  EMAIL_VERIFICATION: 24 * 60 * 60 * 1000, // 24 hours
  PASSWORD_RESET: 30 * 60 * 1000, // 30 minutes
});
