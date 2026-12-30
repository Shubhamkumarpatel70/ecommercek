import { Router } from 'express';
import { PRODUCT_STATUS } from '../config/constants.js';
import { Brand, Category, Product, WebsiteSettings } from '../models/index.js';

const router = Router();

const escapeXml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const resolveSiteBaseUrl = async () => {
  try {
    const settings = await WebsiteSettings.findOne({ singletonKey: 'DEFAULT' })
      .select('seoDefaults.canonicalBaseUrl')
      .lean();
    if (settings?.seoDefaults?.canonicalBaseUrl) {
      return settings.seoDefaults.canonicalBaseUrl.replace(/\/$/, '');
    }
  } catch {
    // Fallback to CLIENT_URL
  }
  const firstOrigin = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)[0];
  return (firstOrigin || 'http://localhost:5173').replace(/\/$/, '');
};

router.get('/robots.txt', async (_req, res) => {
  const baseUrl = await resolveSiteBaseUrl();
  const content = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /super-admin',
    'Disallow: /account',
    'Disallow: /api/',
    'Disallow: /go/',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ].join('\n');

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  return res.status(200).send(content);
});

router.get('/sitemap.xml', async (_req, res) => {
  try {
    const baseUrl = await resolveSiteBaseUrl();
    const [products, categories, brands] = await Promise.all([
      Product.find({ status: PRODUCT_STATUS.PUBLISHED })
        .select('slug updatedAt publishedAt')
        .sort({ updatedAt: -1 })
        .limit(5000)
        .lean(),
      Category.find({ isActive: true }).select('slug updatedAt').lean(),
      Brand.find({ isActive: true }).select('slug updatedAt').lean(),
    ]);

    const urls = [
      { loc: `${baseUrl}/`, changefreq: 'daily', priority: '1.0' },
      { loc: `${baseUrl}/products`, changefreq: 'daily', priority: '0.9' },
      { loc: `${baseUrl}/categories`, changefreq: 'weekly', priority: '0.8' },
      { loc: `${baseUrl}/about`, changefreq: 'monthly', priority: '0.5' },
      { loc: `${baseUrl}/faq`, changefreq: 'monthly', priority: '0.5' },
      { loc: `${baseUrl}/contact`, changefreq: 'monthly', priority: '0.5' },
      { loc: `${baseUrl}/privacy-policy`, changefreq: 'yearly', priority: '0.3' },
      { loc: `${baseUrl}/terms-and-conditions`, changefreq: 'yearly', priority: '0.3' },
      { loc: `${baseUrl}/affiliate-disclosure`, changefreq: 'yearly', priority: '0.3' },
    ];

    categories.forEach((c) => {
      urls.push({
        loc: `${baseUrl}/category/${c.slug}`,
        lastmod: c.updatedAt ? new Date(c.updatedAt).toISOString() : undefined,
        changefreq: 'weekly',
        priority: '0.7',
      });
    });

    brands.forEach((b) => {
      urls.push({
        loc: `${baseUrl}/brand/${b.slug}`,
        lastmod: b.updatedAt ? new Date(b.updatedAt).toISOString() : undefined,
        changefreq: 'weekly',
        priority: '0.6',
      });
    });

    products.forEach((p) => {
      const dt = p.updatedAt || p.publishedAt;
      urls.push({
        loc: `${baseUrl}/product/${p.slug}`,
        lastmod: dt ? new Date(dt).toISOString() : undefined,
        changefreq: 'daily',
        priority: '0.8',
      });
    });

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map((u) => {
        const lastmod = u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : '';
        return `  <url><loc>${escapeXml(u.loc)}</loc>${lastmod}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`;
      }),
      '</urlset>',
    ].join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(200).send(xml);
  } catch (err) {
    console.error('[SEO] Sitemap generation failed:', err.message);
    return res.status(503).send('Sitemap temporarily unavailable');
  }
});

export default router;
