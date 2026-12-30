import mongoose from 'mongoose';
import { DEVICE_CATEGORIES, PRODUCT_STATUS } from '../config/constants.js';
import { AffiliateClick, AffiliateLink, Product } from '../models/index.js';
import { isSafeHttpUrl } from '../utils/sanitize.js';

const detectDeviceCategory = (userAgent = '') => {
  const ua = String(userAgent).toLowerCase();
  if (!ua) return DEVICE_CATEGORIES.OTHER;
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(ua)) {
    return DEVICE_CATEGORIES.TABLET;
  }
  if (
    /mobile|iphone|ipod|blackberry|iemobile|opera mini|windows phone|android.*mobi/i.test(ua)
  ) {
    return DEVICE_CATEGORIES.MOBILE;
  }
  if (/windows nt|macintosh|linux|cros|x11/i.test(ua)) {
    return DEVICE_CATEGORIES.DESKTOP;
  }
  return DEVICE_CATEGORIES.OTHER;
};

const getClientBaseUrl = () => {
  const first = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)[0];
  return (first || 'http://localhost:5173').replace(/\/$/, '');
};

const extractSessionId = (req) => {
  const headerVal = req.headers['x-session-id'];
  if (headerVal) return String(headerVal).slice(0, 120);
  const cookieVal = req.cookies?.aff_sid;
  if (cookieVal) return String(cookieVal).slice(0, 120);
  return '';
};

const isLikelyBot = (userAgent = '') =>
  /bot|crawler|spider|slurp|mediapartners|facebookexternalhit|whatsapp|preview|headless|curl|wget|python-requests/i.test(
    String(userAgent)
  );

export const redirectAffiliateLink = async (req, res) => {
  const { linkId } = req.params;
  const fallbackBase = getClientBaseUrl();

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (!mongoose.Types.ObjectId.isValid(linkId)) {
    return res.redirect(302, `${fallbackBase}/products`);
  }

  try {
    const link = await AffiliateLink.findById(linkId)
      .populate('productId', 'slug status')
      .lean();

    if (!link) {
      return res.redirect(302, `${fallbackBase}/products`);
    }

    const product = link.productId;
    const productUrl = product?.slug
      ? `${fallbackBase}/product/${product.slug}`
      : `${fallbackBase}/products`;

    if (
      !link.isActive ||
      !product ||
      product.status !== PRODUCT_STATUS.PUBLISHED ||
      !isSafeHttpUrl(link.affiliateUrl)
    ) {
      return res.redirect(302, productUrl);
    }

    const userAgent = req.headers['user-agent'] || '';
    const deviceCategory = detectDeviceCategory(userAgent);
    const referrer = String(req.headers.referer || req.headers.referrer || '').slice(0, 500);
    const anonymousSessionId = extractSessionId(req);

    // Avoid inflating analytics with obvious automated crawlers
    if (!isLikelyBot(userAgent)) {
      Promise.all([
        AffiliateClick.create({
          productId: product._id,
          affiliateLinkId: link._id,
          marketplaceName: link.marketplaceName,
          clickedAt: new Date(),
          anonymousSessionId,
          referrer,
          deviceCategory,
        }),
        AffiliateLink.updateOne({ _id: link._id }, { $inc: { clickCount: 1 } }),
        Product.updateOne({ _id: product._id }, { $inc: { clickCount: 1 } }),
      ]).catch((err) => {
        console.error('[TRACKING] Failed to record affiliate click:', err.message);
      });
    }

    res.setHeader('Referrer-Policy', 'no-referrer-when-downgrade');
    return res.redirect(302, link.affiliateUrl);
  } catch (err) {
    console.error('[TRACKING] Redirect error:', err.message);
    return res.redirect(302, `${fallbackBase}/products`);
  }
};
