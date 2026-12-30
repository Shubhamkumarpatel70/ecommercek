import mongoose from 'mongoose';

const faqItemSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true, maxlength: 300 },
    answer: { type: String, required: true, trim: true, maxlength: 2000 },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { _id: true }
);

const navLinkSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 60 },
    url: { type: String, required: true, trim: true, maxlength: 300 },
    sortOrder: { type: Number, default: 0 },
    isExternal: { type: Boolean, default: false },
  },
  { _id: false }
);

const websiteSettingsSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'DEFAULT',
      unique: true,
    },
    siteName: {
      type: String,
      default: 'FindWise Deals',
      trim: true,
      maxlength: 100,
    },
    siteDescription: {
      type: String,
      default:
        'Discover curated products and compare offers across trusted online marketplaces.',
      trim: true,
      maxlength: 500,
    },
    logo: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    favicon: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    primaryColor: {
      type: String,
      default: '#2563EB',
    },
    secondaryColor: {
      type: String,
      default: '#0F172A',
    },
    contactEmail: {
      type: String,
      default: 'support@example.com',
      trim: true,
    },
    contactPhone: {
      type: String,
      default: '',
      trim: true,
    },
    contactAddress: {
      type: String,
      default: '',
      trim: true,
    },
    socialLinks: {
      facebook: { type: String, default: '' },
      twitter: { type: String, default: '' },
      instagram: { type: String, default: '' },
      youtube: { type: String, default: '' },
      linkedin: { type: String, default: '' },
    },
    footerContent: {
      aboutText: {
        type: String,
        default:
          'We help shoppers discover products from trusted online marketplaces. Purchases and payments are completed securely on the destination store.',
      },
      copyrightText: {
        type: String,
        default: 'All rights reserved.',
      },
    },
    navigationMenus: {
      header: { type: [navLinkSchema], default: [] },
      footerQuickLinks: { type: [navLinkSchema], default: [] },
    },
    affiliateDisclosure: {
      type: String,
      default:
        'Disclosure: As an affiliate platform, we may earn a small commission when you purchase through links on our site at no extra cost to you. Prices and availability are subject to change on the destination marketplace.',
    },
    policyPages: {
      about: { type: String, default: '' },
      privacyPolicy: { type: String, default: '' },
      termsAndConditions: { type: String, default: '' },
    },
    faqItems: {
      type: [faqItemSchema],
      default: [],
    },
    seoDefaults: {
      metaTitle: { type: String, default: 'FindWise Deals - Multi-Category Product Discovery' },
      metaDescription: {
        type: String,
        default:
          'Browse curated products, explore categories, and compare deals from Amazon, Flipkart, and other trusted online stores.',
      },
      ogImage: { type: String, default: '' },
      canonicalBaseUrl: { type: String, default: '' },
    },
    homepageSections: {
      showHero: { type: Boolean, default: true },
      showFeaturedCategories: { type: Boolean, default: true },
      showFeaturedProducts: { type: Boolean, default: true },
      showTrendingProducts: { type: Boolean, default: true },
      showLatestProducts: { type: Boolean, default: true },
      showBestDeals: { type: Boolean, default: true },
      showPromoBanners: { type: Boolean, default: true },
      showNewsletter: { type: Boolean, default: true },
    },
    requireAdminApproval: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

export const WebsiteSettings = mongoose.model('WebsiteSettings', websiteSettingsSchema);
