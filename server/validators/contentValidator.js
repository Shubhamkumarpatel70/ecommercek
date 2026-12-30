import { z } from 'zod';
import { BANNER_PLACEMENTS, MESSAGE_STATUS } from '../config/constants.js';
import { isSafeHttpUrl } from '../utils/sanitize.js';

const objectIdRegex = /^[a-fA-F0-9]{24}$/;
const objectIdField = z.string().regex(objectIdRegex, 'Invalid ID format');

export const idParamSchema = z.object({
  id: objectIdField,
});

const safeUrlOrPath = z
  .string()
  .trim()
  .max(300)
  .refine(
    (val) => !val || val.startsWith('/') || isSafeHttpUrl(val),
    'Must be a relative path (/...) or a valid http/https URL'
  );

const optionalSafeHttpUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .default('')
  .refine((val) => !val || isSafeHttpUrl(val), 'Must be a valid http/https URL');

const imageSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, 'Image URL is required')
    .refine(isSafeHttpUrl, 'Image URL must be a valid http/https URL'),
  publicId: z.string().trim().optional().default(''),
});

const optionalDate = z
  .union([z.string(), z.date(), z.null(), z.undefined()])
  .transform((val) => {
    if (!val) return null;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? null : d;
  });

export const createBannerSchema = z
  .object({
    title: z.string().trim().min(2, 'Title must be at least 2 characters').max(160),
    subtitle: z.string().trim().max(400).optional().default(''),
    image: imageSchema,
    ctaText: z.string().trim().max(60).optional().default('Explore Deals'),
    ctaUrl: safeUrlOrPath.optional().default('/products'),
    placement: z.enum(Object.values(BANNER_PLACEMENTS)).optional().default(BANNER_PLACEMENTS.HERO),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
    isActive: z.boolean().optional().default(true),
    startDate: optionalDate,
    endDate: optionalDate,
  })
  .refine(
    (data) => !data.startDate || !data.endDate || data.endDate >= data.startDate,
    { message: 'End date must be on or after start date', path: ['endDate'] }
  );

export const updateBannerSchema = z
  .object({
    title: z.string().trim().min(2).max(160).optional(),
    subtitle: z.string().trim().max(400).optional(),
    image: imageSchema.optional(),
    ctaText: z.string().trim().max(60).optional(),
    ctaUrl: safeUrlOrPath.optional(),
    placement: z.enum(Object.values(BANNER_PLACEMENTS)).optional(),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
    isActive: z.boolean().optional(),
    startDate: optionalDate,
    endDate: optionalDate,
  })
  .refine(
    (data) => !data.startDate || !data.endDate || data.endDate >= data.startDate,
    { message: 'End date must be on or after start date', path: ['endDate'] }
  );

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please provide a valid email address').max(160),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(200),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(5000),
});

export const updateMessageStatusSchema = z.object({
  status: z.enum(Object.values(MESSAGE_STATUS)).optional(),
  adminNotes: z.string().trim().max(2000).optional(),
});

export const newsletterSubscribeSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(160),
});

const faqItemSchema = z.object({
  question: z.string().trim().min(2, 'FAQ question is required').max(300),
  answer: z.string().trim().min(2, 'FAQ answer is required').max(2000),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

const navLinkSchema = z.object({
  label: z.string().trim().min(1).max(60),
  url: safeUrlOrPath,
  sortOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
  isExternal: z.boolean().optional().default(false),
});

const optionalImageSchema = z.object({
  url: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((val) => !val || isSafeHttpUrl(val), 'Image URL must be a valid http/https URL'),
  publicId: z.string().trim().optional().default(''),
});

export const updateSettingsSchema = z.object({
  siteName: z.string().trim().min(2).max(100).optional(),
  siteDescription: z.string().trim().max(500).optional(),
  logo: optionalImageSchema.optional(),
  favicon: optionalImageSchema.optional(),
  primaryColor: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a 6-digit hex code')
    .optional(),
  secondaryColor: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a 6-digit hex code')
    .optional(),
  contactEmail: z.string().trim().email('Invalid contact email').max(160).optional(),
  contactPhone: z.string().trim().max(40).optional(),
  contactAddress: z.string().trim().max(300).optional(),
  socialLinks: z
    .object({
      facebook: optionalSafeHttpUrl,
      twitter: optionalSafeHttpUrl,
      instagram: optionalSafeHttpUrl,
      youtube: optionalSafeHttpUrl,
      linkedin: optionalSafeHttpUrl,
    })
    .optional(),
  footerContent: z
    .object({
      aboutText: z.string().trim().max(1000).optional(),
      copyrightText: z.string().trim().max(200).optional(),
    })
    .optional(),
  navigationMenus: z
    .object({
      header: z.array(navLinkSchema).max(20).optional(),
      footerQuickLinks: z.array(navLinkSchema).max(20).optional(),
    })
    .optional(),
  affiliateDisclosure: z.string().trim().max(2000).optional(),
  policyPages: z
    .object({
      about: z.string().max(30000).optional(),
      privacyPolicy: z.string().max(30000).optional(),
      termsAndConditions: z.string().max(30000).optional(),
    })
    .optional(),
  faqItems: z.array(faqItemSchema).max(50).optional(),
  seoDefaults: z
    .object({
      metaTitle: z.string().trim().max(160).optional(),
      metaDescription: z.string().trim().max(400).optional(),
      ogImage: optionalSafeHttpUrl,
      canonicalBaseUrl: optionalSafeHttpUrl,
    })
    .optional(),
  homepageSections: z
    .object({
      showHero: z.boolean().optional(),
      showFeaturedCategories: z.boolean().optional(),
      showFeaturedProducts: z.boolean().optional(),
      showTrendingProducts: z.boolean().optional(),
      showLatestProducts: z.boolean().optional(),
      showBestDeals: z.boolean().optional(),
      showPromoBanners: z.boolean().optional(),
      showNewsletter: z.boolean().optional(),
    })
    .optional(),
  requireAdminApproval: z.boolean().optional(),
});
