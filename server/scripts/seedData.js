import 'dotenv/config';
import { connectDB, disconnectDB } from '../config/db.js';
import { BANNER_PLACEMENTS, PRODUCT_STATUS, ROLES } from '../config/constants.js';
import {
  AffiliateLink,
  Banner,
  Brand,
  Category,
  Product,
  User,
  WebsiteSettings,
} from '../models/index.js';
import { generateSlug } from '../utils/slug.js';

const SAMPLE_CATEGORIES = [
  {
    name: 'Electronics',
    description: 'Smartphones, laptops, audio gear, and everyday tech essentials.',
    image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=800&q=80',
    isFeatured: true,
    sortOrder: 1,
    children: ['Smartphones', 'Laptops', 'Audio & Headphones'],
  },
  {
    name: 'Home & Kitchen',
    description: 'Smart appliances, cookware, lighting, and modern home upgrades.',
    image: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80',
    isFeatured: true,
    sortOrder: 2,
    children: ['Kitchen Appliances', 'Smart Lighting'],
  },
  {
    name: 'Fashion',
    description: 'Curated footwear, watches, bags, and seasonal apparel.',
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=800&q=80',
    isFeatured: true,
    sortOrder: 3,
    children: ['Watches', 'Bags & Backpacks'],
  },
  {
    name: 'Fitness & Sports',
    description: 'Wearables, workout equipment, and outdoor accessories.',
    image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=80',
    isFeatured: true,
    sortOrder: 4,
    children: ['Smartwatches', 'Home Gym'],
  },
];

const SAMPLE_BRANDS = [
  { name: 'Sony', description: 'Audio, imaging, and consumer electronics leader.' },
  { name: 'Samsung', description: 'Smartphones, displays, and smart home technology.' },
  { name: 'Philips', description: 'Home appliances, personal care, and smart lighting.' },
  { name: 'Lenovo', description: 'Reliable laptops and productivity hardware.' },
  { name: 'Nike', description: 'Performance footwear, apparel, and training gear.' },
  { name: 'Casio', description: 'Durable digital and analog timepieces.' },
];

const SAMPLE_PRODUCTS = [
  {
    title: 'Sony WH-1000XM5 Wireless Noise-Canceling Headphones',
    shortDescription:
      'Industry-leading noise cancellation, up to 30 hours battery life, and multipoint Bluetooth.',
    description:
      'Designed for commuters and studio listeners alike, the Sony WH-1000XM5 combines dual noise-canceling processors with lightweight comfort and clear voice pickup for calls.',
    categoryName: 'Electronics',
    subcategoryName: 'Audio & Headphones',
    brandName: 'Sony',
    tags: ['wireless', 'headphones', 'anc', 'bluetooth', 'sony'],
    regularPrice: 34990,
    currentPrice: 26990,
    isFeatured: true,
    images: [
      'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80',
    ],
    highlights: [
      'Active Noise Cancellation with Auto NC Optimizer',
      'Up to 30 hours battery life with quick charging',
      'Multipoint Bluetooth connection for two devices',
    ],
    specifications: [
      { label: 'Driver Size', value: '30 mm' },
      { label: 'Connectivity', value: 'Bluetooth 5.2 / 3.5 mm' },
      { label: 'Weight', value: '250 g' },
    ],
    links: [
      {
        marketplaceName: 'Amazon',
        affiliateUrl: 'https://www.amazon.in/dp/B09XS7JWHH',
        buttonText: 'Buy on Amazon',
        priceOnMarketplace: 26990,
        isPrimary: true,
      },
      {
        marketplaceName: 'Flipkart',
        affiliateUrl: 'https://www.flipkart.com/search?q=Sony+WH-1000XM5',
        buttonText: 'Buy on Flipkart',
        priceOnMarketplace: 27490,
        isPrimary: false,
      },
    ],
  },
  {
    title: 'Lenovo ThinkBook 14 Business Laptop (16GB RAM, 512GB SSD)',
    shortDescription:
      'Slim aluminum chassis with fast SSD storage, backlit keyboard, and fingerprint power button.',
    description:
      'Built for hybrid professionals and students seeking dependable performance, crisp 14-inch FHD anti-glare display, and modern USB-C connectivity.',
    categoryName: 'Electronics',
    subcategoryName: 'Laptops',
    brandName: 'Lenovo',
    tags: ['laptop', 'business', 'ultrabook', 'lenovo', '16gb'],
    regularPrice: 69990,
    currentPrice: 54990,
    isFeatured: true,
    images: [
      'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1000&q=80',
    ],
    highlights: [
      '14-inch Full HD IPS anti-glare display',
      '16GB DDR4 RAM and 512GB NVMe SSD',
      'Integrated webcam privacy shutter',
    ],
    specifications: [
      { label: 'Memory', value: '16 GB' },
      { label: 'Storage', value: '512 GB SSD' },
      { label: 'Screen Size', value: '14 inches' },
    ],
    links: [
      {
        marketplaceName: 'Amazon',
        affiliateUrl: 'https://www.amazon.in/s?k=Lenovo+ThinkBook+14',
        buttonText: 'Buy on Amazon',
        priceOnMarketplace: 54990,
        isPrimary: true,
      },
      {
        marketplaceName: 'Flipkart',
        affiliateUrl: 'https://www.flipkart.com/search?q=Lenovo+ThinkBook+14',
        buttonText: 'Check on Flipkart',
        priceOnMarketplace: 55990,
        isPrimary: false,
      },
    ],
  },
  {
    title: 'Philips Digital Air Fryer 4.1L Rapid Air',
    shortDescription:
      'Touchscreen presets for frying, baking, roasting, and reheating with minimal oil.',
    description:
      'Compact 4.1-liter capacity designed for daily family meals. Features dishwasher-safe removable basket and adjustable timer up to 60 minutes.',
    categoryName: 'Home & Kitchen',
    subcategoryName: 'Kitchen Appliances',
    brandName: 'Philips',
    tags: ['kitchen', 'air-fryer', 'appliance', 'philips', 'cooking'],
    regularPrice: 11995,
    currentPrice: 7999,
    isFeatured: true,
    images: [
      'https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=1000&q=80',
    ],
    highlights: [
      '4.1L basket with Rapid Air technology',
      '7 one-touch cooking presets',
      'Keep-warm mode for flexible serving',
    ],
    specifications: [
      { label: 'Capacity', value: '4.1 Liters' },
      { label: 'Power', value: '1400 Watts' },
      { label: 'Control Type', value: 'Digital Touch' },
    ],
    links: [
      {
        marketplaceName: 'Amazon',
        affiliateUrl: 'https://www.amazon.in/s?k=Philips+Air+Fryer+4.1L',
        buttonText: 'Buy on Amazon',
        priceOnMarketplace: 7999,
        isPrimary: true,
      },
      {
        marketplaceName: 'Flipkart',
        affiliateUrl: 'https://www.flipkart.com/search?q=Philips+Air+Fryer',
        buttonText: 'Buy on Flipkart',
        priceOnMarketplace: 8199,
        isPrimary: false,
      },
    ],
  },
  {
    title: 'Samsung Galaxy Watch Classic Bluetooth Smartwatch',
    shortDescription:
      'Everyday health tracking, GPS workout logging, and bright AMOLED always-on display.',
    description:
      'Track sleep stages, heart rate, and daily steps with a rotating bezel and durable stainless steel casing compatible with Android smartphones.',
    categoryName: 'Fitness & Sports',
    subcategoryName: 'Smartwatches',
    brandName: 'Samsung',
    tags: ['smartwatch', 'fitness', 'samsung', 'wearable', 'gps'],
    regularPrice: null,
    currentPrice: 19999,
    isFeatured: true,
    images: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80',
    ],
    highlights: [
      'Rotating physical bezel for easy navigation',
      'Built-in GPS and multi-sport tracking',
      'Water resistant for daily workouts',
    ],
    specifications: [
      { label: 'Display', value: 'Super AMOLED' },
      { label: 'Connectivity', value: 'Bluetooth / Wi-Fi' },
      { label: 'Compatibility', value: 'Android' },
    ],
    links: [
      {
        marketplaceName: 'Samsung Store',
        affiliateUrl: 'https://www.samsung.com/in/watches/',
        buttonText: 'View Deal',
        priceOnMarketplace: 19999,
        isPrimary: true,
      },
    ],
  },
  {
    title: 'Casio Vintage Digital Stainless Steel Watch',
    shortDescription:
      'Minimalist retro design with LED backlight, daily alarm, stopwatch, and durable bracelet.',
    description:
      'An iconic everyday timepiece with a slim profile, adjustable stainless steel clasp, and multi-year battery longevity.',
    categoryName: 'Fashion',
    subcategoryName: 'Watches',
    brandName: 'Casio',
    tags: ['watch', 'casio', 'vintage', 'fashion', 'steel'],
    regularPrice: 2495,
    currentPrice: 1895,
    isFeatured: false,
    images: [
      'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1000&q=80',
    ],
    highlights: [
      'Water resistant for everyday splashes',
      'Built-in stopwatch and daily alarm',
      'Adjustable stainless steel band',
    ],
    specifications: [
      { label: 'Band Material', value: 'Stainless Steel' },
      { label: 'Movement', value: 'Quartz Digital' },
    ],
    links: [
      {
        marketplaceName: 'Amazon',
        affiliateUrl: 'https://www.amazon.in/s?k=Casio+Vintage+Watch',
        buttonText: 'Buy on Amazon',
        priceOnMarketplace: 1895,
        isPrimary: true,
      },
      {
        marketplaceName: 'Flipkart',
        affiliateUrl: 'https://www.flipkart.com/search?q=Casio+Vintage+Watch',
        buttonText: 'Buy on Flipkart',
        priceOnMarketplace: 1920,
        isPrimary: false,
      },
    ],
  },
];

const SAMPLE_BANNERS = [
  {
    title: 'Compare Trusted Deals Across Top Marketplaces',
    subtitle:
      'Discover curated electronics, home essentials, fashion, and fitness gear — buy securely on Amazon, Flipkart, and official brand stores.',
    image: {
      url: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1600&q=80',
      publicId: '',
    },
    ctaText: 'Browse All Products',
    ctaUrl: '/products',
    placement: BANNER_PLACEMENTS.HERO,
    sortOrder: 1,
    isActive: true,
  },
  {
    title: 'Upgrade Your Home Workspace',
    subtitle: 'Explore laptops, audio gear, and desk accessories curated for focus and value.',
    image: {
      url: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1400&q=80',
      publicId: '',
    },
    ctaText: 'Shop Electronics',
    ctaUrl: '/category/electronics',
    placement: BANNER_PLACEMENTS.HOME_MID,
    sortOrder: 1,
    isActive: true,
  },
];

const run = async () => {
  await connectDB();

  const owner =
    (await User.findOne({ role: ROLES.SUPER_ADMIN })) ||
    (await User.findOne({ role: ROLES.ADMIN }));

  if (!owner) {
    throw new Error(
      'No Super Admin found. Run "npm run init:super-admin" first before seeding sample data.'
    );
  }

  // Upsert Categories (parent + children)
  const categoryMap = new Map();
  for (const cat of SAMPLE_CATEGORIES) {
    const slug = generateSlug(cat.name);
    let parent = await Category.findOne({ slug });
    if (!parent) {
      parent = await Category.create({
        name: cat.name,
        slug,
        description: cat.description,
        image: { url: cat.image, publicId: '' },
        isFeatured: cat.isFeatured,
        sortOrder: cat.sortOrder,
        isActive: true,
      });
    }
    categoryMap.set(cat.name, parent);

    for (const childName of cat.children || []) {
      const childSlug = generateSlug(childName);
      let child = await Category.findOne({ slug: childSlug });
      if (!child) {
        child = await Category.create({
          name: childName,
          slug: childSlug,
          parentCategory: parent._id,
          isActive: true,
          sortOrder: 1,
        });
      }
      categoryMap.set(childName, child);
    }
  }

  // Upsert Brands
  const brandMap = new Map();
  for (const b of SAMPLE_BRANDS) {
    const slug = generateSlug(b.name);
    let brand = await Brand.findOne({ slug });
    if (!brand) {
      brand = await Brand.create({
        name: b.name,
        slug,
        description: b.description,
        isActive: true,
      });
    }
    brandMap.set(b.name, brand);
  }

  // Insert Sample Products & Affiliate Links (skip if slug already exists)
  let createdProducts = 0;
  for (const item of SAMPLE_PRODUCTS) {
    const slug = generateSlug(item.title);
    const existing = await Product.findOne({ slug });
    if (existing) continue;

    const category = categoryMap.get(item.categoryName);
    const subcategory = categoryMap.get(item.subcategoryName) || null;
    const brand = brandMap.get(item.brandName) || null;

    const product = await Product.create({
      title: item.title,
      slug,
      shortDescription: item.shortDescription,
      description: item.description,
      category: category._id,
      subcategory: subcategory?._id || null,
      brand: brand?._id || null,
      tags: item.tags,
      regularPrice: item.regularPrice,
      currentPrice: item.currentPrice,
      isFeatured: item.isFeatured,
      images: item.images.map((url, idx) => ({
        url,
        publicId: '',
        alt: item.title,
        isPrimary: idx === 0,
        sortOrder: idx,
      })),
      highlights: item.highlights,
      specifications: item.specifications,
      status: PRODUCT_STATUS.PUBLISHED,
      createdBy: owner._id,
      approvedBy: owner._id,
      approvedAt: new Date(),
      publishedAt: new Date(),
    });

    for (const link of item.links) {
      await AffiliateLink.create({
        productId: product._id,
        marketplaceName: link.marketplaceName,
        affiliateUrl: link.affiliateUrl,
        buttonText: link.buttonText,
        priceOnMarketplace: link.priceOnMarketplace,
        isPrimary: link.isPrimary,
        isActive: true,
        createdBy: owner._id,
      });
    }
    createdProducts += 1;
  }

  // Insert Sample Banners if none exist
  const bannerCount = await Banner.countDocuments();
  if (bannerCount === 0) {
    await Banner.insertMany(SAMPLE_BANNERS);
  }

  // Ensure settings singleton exists
  await WebsiteSettings.findOneAndUpdate(
    { singletonKey: 'DEFAULT' },
    { $setOnInsert: { singletonKey: 'DEFAULT' } },
    { upsert: true, new: true }
  );

  console.log(
    `[SEED] Done. Categories: ${categoryMap.size}, Brands: ${brandMap.size}, New Products: ${createdProducts}, Banners: ${bannerCount === 0 ? SAMPLE_BANNERS.length : 'unchanged'}`
  );
};

run()
  .catch((err) => {
    console.error('[SEED ERROR]', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
