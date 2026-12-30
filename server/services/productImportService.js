import { ApiError } from '../utils/ApiError.js';

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^0\./,
  /^::1$/,
  /\.local$/i,
];

const MARKETPLACE_MATCHERS = [
  { name: 'Amazon', pattern: /(^|\.)amazon\./i, buttonText: 'Buy on Amazon' },
  { name: 'Flipkart', pattern: /(^|\.)flipkart\./i, buttonText: 'Buy on Flipkart' },
  { name: 'Myntra', pattern: /(^|\.)myntra\./i, buttonText: 'Buy on Myntra' },
  { name: 'Ajio', pattern: /(^|\.)ajio\./i, buttonText: 'Buy on Ajio' },
  { name: 'Croma', pattern: /(^|\.)croma\./i, buttonText: 'Buy on Croma' },
  { name: 'Reliance Digital', pattern: /(^|\.)reliancedigital\./i, buttonText: 'Buy on Reliance Digital' },
  { name: 'Tata CLiQ', pattern: /(^|\.)tatacliq\./i, buttonText: 'Buy on Tata CLiQ' },
  { name: 'Meesho', pattern: /(^|\.)meesho\./i, buttonText: 'Buy on Meesho' },
];

export const detectMarketplace = (hostname = '') => {
  const match = MARKETPLACE_MATCHERS.find((m) => m.pattern.test(hostname));
  if (match) {
    return { marketplaceName: match.name, buttonText: match.buttonText };
  }
  const cleanHost = hostname.replace(/^www\./i, '').split('.')[0] || 'Store';
  const label = cleanHost.charAt(0).toUpperCase() + cleanHost.slice(1);
  return { marketplaceName: label, buttonText: 'View Deal' };
};

export const importFromProductUrl = async (rawUrl) => {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw ApiError.badRequest('Please enter a valid http or https product URL');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw ApiError.badRequest('Only http and https URLs are supported');
  }

  if (PRIVATE_HOST_PATTERNS.some((rx) => rx.test(parsed.hostname))) {
    throw ApiError.badRequest('Private or local network URLs are not allowed');
  }

  const { marketplaceName, buttonText } = detectMarketplace(parsed.hostname);

  // Authorized marketplace API adapter hook:
  // No unauthorized scraping is performed. When official affiliate API credentials
  // (e.g., Amazon PA-API or Flipkart Affiliate Feed API) are configured in server/.env,
  // provider adapters can populate verified title, image, price, and description here.
  const amazonConfigured = Boolean(
    process.env.AMAZON_PA_ACCESS_KEY && process.env.AMAZON_PA_SECRET_KEY && process.env.AMAZON_PA_PARTNER_TAG
  );
  const flipkartConfigured = Boolean(
    process.env.FLIPKART_AFFILIATE_ID && process.env.FLIPKART_AFFILIATE_TOKEN
  );

  const hasApiProvider =
    (marketplaceName === 'Amazon' && amazonConfigured) ||
    (marketplaceName === 'Flipkart' && flipkartConfigured);

  return {
    imported: false,
    requiresManualEntry: true,
    productUrl: parsed.toString(),
    marketplaceName,
    suggestedButtonText: buttonText,
    apiConfigured: hasApiProvider,
    fields: {
      title: '',
      description: '',
      brand: '',
      imageUrl: '',
      currentPrice: null,
    },
    message: hasApiProvider
      ? `${marketplaceName} API credentials are detected, but this endpoint requires your store's signed product feed adapter. The affiliate link has been prepared — please review and enter product details manually.`
      : `Automatic import is unavailable for ${marketplaceName} because no authorized marketplace API is configured (unauthorized scraping is disabled). The affiliate link has been detected and prepared — please enter product details and upload images manually.`,
  };
};
