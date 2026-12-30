import 'dotenv/config';
import { connectDB, disconnectDB } from '../config/db.js';
import { ALL_PERMISSIONS, ROLES } from '../config/constants.js';
import { User } from '../models/User.js';
import { WebsiteSettings } from '../models/WebsiteSettings.js';
import { AdminActivityLog } from '../models/AdminActivityLog.js';

const validatePasswordStrength = (password) => {
  if (!password || password.length < 10) {
    return 'SUPER_ADMIN_PASSWORD must be at least 10 characters long.';
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'SUPER_ADMIN_PASSWORD must include uppercase, lowercase, and numeric characters.';
  }
  return null;
};

const ensureDefaultSettings = async () => {
  const existing = await WebsiteSettings.findOne({ singletonKey: 'DEFAULT' });
  if (existing) return existing;

  return WebsiteSettings.create({
    singletonKey: 'DEFAULT',
    siteName: 'FindWise Deals',
    siteDescription:
      'Discover curated products and compare offers across trusted online marketplaces.',
    primaryColor: '#2563EB',
    secondaryColor: '#0F172A',
    navigationMenus: {
      header: [
        { label: 'Home', url: '/', sortOrder: 1 },
        { label: 'All Products', url: '/products', sortOrder: 2 },
        { label: 'Categories', url: '/categories', sortOrder: 3 },
        { label: 'About Us', url: '/about', sortOrder: 4 },
        { label: 'Contact Us', url: '/contact', sortOrder: 5 },
      ],
      footerQuickLinks: [
        { label: 'All Products', url: '/products', sortOrder: 1 },
        { label: 'Categories', url: '/categories', sortOrder: 2 },
        { label: 'About Us', url: '/about', sortOrder: 3 },
        { label: 'FAQ', url: '/faq', sortOrder: 4 },
        { label: 'Contact Us', url: '/contact', sortOrder: 5 },
      ],
    },
    policyPages: {
      about:
        'FindWise Deals is an independent multi-category product discovery platform. We curate products from trusted online marketplaces so shoppers can compare features and visit official store pages directly.',
      privacyPolicy:
        'We respect your privacy. We collect only the information needed to provide your account, wishlist, newsletter subscription, and privacy-conscious anonymous analytics.',
      termsAndConditions:
        'Purchases, shipping, warranties, and returns are handled exclusively by the external marketplace where you complete your order. Prices and availability can change on destination stores without notice.',
    },
    faqItems: [
      {
        question: 'Do I buy products directly on this website?',
        answer:
          'No. We are an affiliate discovery platform. Clicking a marketplace button redirects you securely to the official store (such as Amazon or Flipkart) to complete your purchase.',
        sortOrder: 1,
        isActive: true,
      },
      {
        question: 'Do affiliate links cost me extra?',
        answer:
          'No. Prices are identical whether you visit via our link or directly. If you buy through an affiliate link, the marketplace may pay us a referral commission at no extra cost to you.',
        sortOrder: 2,
        isActive: true,
      },
      {
        question: 'How do I save products to compare later?',
        answer:
          'Create a free customer account and use the wishlist button on any product card or product page. Your wishlist is synced across devices.',
        sortOrder: 3,
        isActive: true,
      },
    ],
  });
};

const run = async () => {
  const name = (process.env.SUPER_ADMIN_NAME || 'Super Admin').trim();
  const email = (process.env.SUPER_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD || '';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Set a valid SUPER_ADMIN_EMAIL in server/.env before running this script.');
  }

  const passwordError = validatePasswordStrength(password);
  if (passwordError) {
    throw new Error(passwordError);
  }

  await connectDB();

  const existingSuperAdmin = await User.findOne({ role: ROLES.SUPER_ADMIN });
  if (existingSuperAdmin) {
    console.log(
      `[INIT] Super Admin already exists (${existingSuperAdmin.email}). No changes made.`
    );
    await ensureDefaultSettings();
    return;
  }

  const existingEmail = await User.findOne({ email });
  if (existingEmail) {
    throw new Error(
      `An account with email ${email} already exists with role ${existingEmail.role}. Choose a unique SUPER_ADMIN_EMAIL.`
    );
  }

  const passwordHash = await User.hashPassword(password);
  const superAdmin = await User.create({
    name,
    email,
    passwordHash,
    role: ROLES.SUPER_ADMIN,
    permissions: [...ALL_PERMISSIONS],
    isVerified: true,
    isActive: true,
  });

  await ensureDefaultSettings();

  await AdminActivityLog.create({
    adminId: superAdmin._id,
    adminRole: ROLES.SUPER_ADMIN,
    action: 'SUPER_ADMIN_INITIALIZED',
    entityType: 'USER',
    entityId: superAdmin._id.toString(),
    description: `Initial Super Admin account created for ${superAdmin.email}`,
    timestamp: new Date(),
  });

  console.log(`[INIT] Super Admin initialized successfully: ${superAdmin.email}`);
  console.log('[INIT] Default WebsiteSettings singleton ensured.');
};

run()
  .catch((err) => {
    console.error('[INIT ERROR]', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
