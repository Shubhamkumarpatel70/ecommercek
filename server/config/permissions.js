import { PERMISSIONS } from './constants.js';

export const PERMISSION_CATALOG = Object.freeze([
  {
    key: PERMISSIONS.PRODUCTS_CREATE,
    label: 'Create Products',
    group: 'Products',
    description: 'Add new draft or pending products and attach affiliate links.',
  },
  {
    key: PERMISSIONS.PRODUCTS_EDIT,
    label: 'Edit Products',
    group: 'Products',
    description: 'Modify product details, pricing, images, and marketplace links.',
  },
  {
    key: PERMISSIONS.PRODUCTS_DELETE,
    label: 'Delete Products',
    group: 'Products',
    description: 'Delete authorized products and associated links.',
  },
  {
    key: PERMISSIONS.PRODUCTS_PUBLISH,
    label: 'Publish Products',
    group: 'Products',
    description: 'Publish or unpublish products directly without approval.',
  },
  {
    key: PERMISSIONS.CATEGORIES_MANAGE,
    label: 'Manage Categories',
    group: 'Catalog',
    description: 'Create, update, reorder, and deactivate categories.',
  },
  {
    key: PERMISSIONS.BRANDS_MANAGE,
    label: 'Manage Brands',
    group: 'Catalog',
    description: 'Create, update, and deactivate product brands.',
  },
  {
    key: PERMISSIONS.BANNERS_MANAGE,
    label: 'Manage Banners',
    group: 'Content',
    description: 'Manage homepage hero and promotional banners.',
  },
  {
    key: PERMISSIONS.CUSTOMERS_VIEW,
    label: 'View Customers',
    group: 'Users',
    description: 'View customer listings and profile summaries.',
  },
  {
    key: PERMISSIONS.ANALYTICS_VIEW,
    label: 'View Analytics',
    group: 'Analytics',
    description: 'Access product view and affiliate click reports.',
  },
  {
    key: PERMISSIONS.MESSAGES_MANAGE,
    label: 'Manage Messages',
    group: 'Support',
    description: 'Read, respond to, archive, and delete contact inquiries.',
  },
  {
    key: PERMISSIONS.NEWSLETTER_MANAGE,
    label: 'Manage Newsletter',
    group: 'Marketing',
    description: 'View and export newsletter subscribers.',
  },
  {
    key: PERMISSIONS.SETTINGS_MANAGE,
    label: 'Manage Settings',
    group: 'System',
    description: 'Update website configuration and SEO defaults.',
  },
]);
