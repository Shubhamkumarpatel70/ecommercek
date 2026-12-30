import { isSafeHttpUrl } from '../utils/sanitize.js';

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^0\./,
  /^::1$/,
  /^\[::1\]$/,
  /\.local$/i,
  /\.internal$/i,
];

const MAX_RESPONSE_BYTES = 1.5 * 1024 * 1024; // 1.5 MB cap
const REQUEST_TIMEOUT_MS = 8000;

const BOT_BLOCK_PATTERNS = [
  /robot check/i,
  /enter the characters you see below/i,
  /automated access to amazon data/i,
  /cf-challenge/i,
  /just a moment\.\.\./i,
  /attention required! \| cloudflare/i,
  /recaptcha/i,
  /hcaptcha/i,
  /verify you are human/i,
];

const isAllowedPublicUrl = (rawUrl) => {
  if (!isSafeHttpUrl(rawUrl)) return false;
  try {
    const parsed = new URL(rawUrl);
    return !PRIVATE_HOST_PATTERNS.some((rx) => rx.test(parsed.hostname));
  } catch {
    return false;
  }
};

const extractAmazonAsin = (rawUrl = '') => {
  const patterns = [
    /\/dp\/([A-Z0-9]{10})(?:[/?#]|$)/i,
    /\/gp\/product\/([A-Z0-9]{10})(?:[/?#]|$)/i,
    /\/product\/([A-Z0-9]{10})(?:[/?#]|$)/i,
  ];
  for (const rx of patterns) {
    const m = String(rawUrl).match(rx);
    if (m) return m[1].toUpperCase();
  }
  return null;
};

const parseNumericPrice = (raw) => {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return Number(raw.toFixed(2));
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[^0-9.,]/g, '').replace(/,/g, '');
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) && num > 0 ? Number(num.toFixed(2)) : null;
};

const findPriceInJsonLd = (node) => {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findPriceInJsonLd(item);
      if (found !== null) return found;
    }
    return null;
  }

  // Handle @graph containers
  if (node['@graph']) {
    const fromGraph = findPriceInJsonLd(node['@graph']);
    if (fromGraph !== null) return fromGraph;
  }

  const offers = node.offers;
  if (offers) {
    const list = Array.isArray(offers) ? offers : [offers];
    for (const offer of list) {
      if (!offer || typeof offer !== 'object') continue;
      const candidate =
        parseNumericPrice(offer.price) ??
        parseNumericPrice(offer.lowPrice) ??
        parseNumericPrice(offer.highPrice);
      if (candidate !== null) return candidate;
    }
  }

  if (node['@type'] === 'Offer' || node['@type'] === 'AggregateOffer') {
    const candidate =
      parseNumericPrice(node.price) ??
      parseNumericPrice(node.lowPrice) ??
      parseNumericPrice(node.highPrice);
    if (candidate !== null) return candidate;
  }

  return null;
};

const extractStructuredPriceFromHtml = (html = '') => {
  // 1. Standard Schema.org JSON-LD (<script type="application/ld+json">)
  const jsonLdRegex = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = jsonLdRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const price = findPriceInJsonLd(parsed);
      if (price !== null) return { price, source: 'JSON-LD' };
    } catch {
      // Skip invalid JSON-LD blocks
    }
  }

  // 2. Standard OpenGraph / Product meta tags
  const metaPatterns = [
    /<meta[^>]+(?:property|name)=["'](?:product:price:amount|og:price:amount)["'][^>]+content=["']([^"']+)["'][^>]*>/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:product:price:amount|og:price:amount)["'][^>]*>/i,
    /<meta[^>]+itemprop=["']price["'][^>]+content=["']([^"']+)["'][^>]*>/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+itemprop=["']price["'][^>]*>/i,
  ];
  for (const rx of metaPatterns) {
    const m = html.match(rx);
    if (m) {
      const price = parseNumericPrice(m[1]);
      if (price !== null) return { price, source: 'META_TAG' };
    }
  }

  return null;
};

const fetchWithRainforestApi = async (rawUrl) => {
  const apiKey = process.env.RAINFOREST_API_KEY;
  if (!apiKey) return null;
  const asin = extractAmazonAsin(rawUrl);
  if (!asin) return null;

  const parsed = new URL(rawUrl);
  const amazonDomain = parsed.hostname.replace(/^www\./i, '');
  const endpoint = new URL('https://api.rainforestapi.com/request');
  endpoint.searchParams.set('api_key', apiKey);
  endpoint.searchParams.set('type', 'product');
  endpoint.searchParams.set('amazon_domain', amazonDomain);
  endpoint.searchParams.set('asin', asin);

  const res = await fetch(endpoint, { signal: AbortSignal.timeout(12000) });
  if (!res.ok) {
    return {
      status: 'ERROR',
      price: null,
      message: `Rainforest API returned HTTP ${res.status}`,
    };
  }
  const data = await res.json();
  const price =
    parseNumericPrice(data?.product?.buybox_winner?.price?.value) ??
    parseNumericPrice(data?.product?.buybox_winner?.rrp?.value);

  if (price === null) {
    return {
      status: 'NO_PRICE_FOUND',
      price: null,
      message: 'Rainforest API responded without an active buybox price.',
    };
  }
  return {
    status: 'OK',
    price,
    source: 'RAINFOREST_API',
    message: `Fetched live price via Rainforest API (${amazonDomain}).`,
  };
};

const fetchWithKeepaApi = async (rawUrl) => {
  const apiKey = process.env.KEEPA_API_KEY;
  if (!apiKey) return null;
  const asin = extractAmazonAsin(rawUrl);
  if (!asin) return null;

  const host = new URL(rawUrl).hostname.toLowerCase();
  const domainMap = {
    'amazon.com': 1,
    'amazon.co.uk': 2,
    'amazon.de': 3,
    'amazon.fr': 4,
    'amazon.co.jp': 5,
    'amazon.ca': 6,
    'amazon.in': 10,
  };
  const matchedKey = Object.keys(domainMap).find((k) => host.endsWith(k));
  const domainId = matchedKey ? domainMap[matchedKey] : 10;

  const endpoint = new URL('https://api.keepa.com/product');
  endpoint.searchParams.set('key', apiKey);
  endpoint.searchParams.set('domain', String(domainId));
  endpoint.searchParams.set('asin', asin);
  endpoint.searchParams.set('stats', '1');

  const res = await fetch(endpoint, { signal: AbortSignal.timeout(12000) });
  if (!res.ok) {
    return {
      status: 'ERROR',
      price: null,
      message: `Keepa API returned HTTP ${res.status}`,
    };
  }
  const data = await res.json();
  const prod = data?.products?.[0];
  // Keepa stats.current[0] = Amazon price, [1] = Marketplace New price (in cents/paise)
  const rawCents =
    prod?.stats?.current?.[0] > 0
      ? prod.stats.current[0]
      : prod?.stats?.current?.[1] > 0
        ? prod.stats.current[1]
        : null;

  if (!rawCents) {
    return {
      status: 'NO_PRICE_FOUND',
      price: null,
      message: 'Keepa API returned no current in-stock price.',
    };
  }

  return {
    status: 'OK',
    price: Number((rawCents / 100).toFixed(2)),
    source: 'KEEPA_API',
    message: 'Fetched live price via Keepa API.',
  };
};

export const fetchLivePriceFromUrl = async (rawUrl) => {
  if (!isAllowedPublicUrl(rawUrl)) {
    return {
      status: 'ERROR',
      price: null,
      message: 'Invalid or non-public URL cannot be checked.',
    };
  }

  const host = new URL(rawUrl).hostname.toLowerCase();

  // 1. Authorized Amazon API adapters (when keys are configured)
  if (/(^|\.)amazon\./i.test(host)) {
    try {
      const rainforestResult = await fetchWithRainforestApi(rawUrl);
      if (rainforestResult) return rainforestResult;
      const keepaResult = await fetchWithKeepaApi(rawUrl);
      if (keepaResult) return keepaResult;
    } catch (err) {
      return {
        status: 'ERROR',
        price: null,
        message: `Authorized API check failed: ${err.message}`,
      };
    }
  }

  // 2. Polite structured-data fetch for standard public product pages
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(rawUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-IN,en;q=0.9',
        'User-Agent': 'FindWiseDealsPriceChecker/1.0 (+structured-data-reader)',
      },
    });

    // Guard against redirect to private host
    if (response.url && !isAllowedPublicUrl(response.url)) {
      return {
        status: 'ERROR',
        price: null,
        message: 'Redirect destination is not allowed.',
      };
    }

    if (response.status === 403 || response.status === 429 || response.status === 503) {
      const isMajorMp = /(amazon|flipkart|myntra|meesho|ajio)\./i.test(host);
      return {
        status: 'BLOCKED',
        price: null,
        message: isMajorMp
          ? `Store blocked direct check (HTTP ${response.status}). Add API key (KEEPA_API_KEY, RAINFOREST_API_KEY, or FLIPKART_AFFILIATE_ID) in server/.env.`
          : `Store blocked automated price check (HTTP ${response.status}). Please update price manually.`,
      };
    }

    if (!response.ok) {
      return {
        status: 'ERROR',
        price: null,
        message: `Product page returned HTTP ${response.status}.`,
      };
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
      return {
        status: 'NO_PRICE_FOUND',
        price: null,
        message: 'Link did not return an HTML product page.',
      };
    }

    // Read up to MAX_RESPONSE_BYTES safely
    const fullText = (await response.text()).slice(0, MAX_RESPONSE_BYTES);

    // Respect anti-bot / CAPTCHA pages immediately — never attempt to bypass
    if (BOT_BLOCK_PATTERNS.some((rx) => rx.test(fullText))) {
      return {
        status: 'BLOCKED',
        price: null,
        message:
          'Store presented a bot check or CAPTCHA. Configure an authorized API key (Keepa / Rainforest / Flipkart Affiliate API) in server/.env.',
      };
    }

    const extracted = extractStructuredPriceFromHtml(fullText);
    if (!extracted) {
      const isMajorMp = /(amazon|flipkart|myntra|meesho|ajio)\./i.test(host);
      return {
        status: isMajorMp ? 'NO_API_KEY' : 'NO_PRICE_FOUND',
        price: null,
        message: isMajorMp
          ? 'No public structured price found. Configure an authorized marketplace API key in server/.env for reliable live prices.'
          : 'No Schema.org JSON-LD or OpenGraph price tag found on this page.',
      };
    }

    return {
      status: 'OK',
      price: extracted.price,
      source: extracted.source,
      message: `Live price fetched from public ${extracted.source} metadata.`,
    };
  } catch (err) {
    if (err.name === 'AbortError') {
      return {
        status: 'ERROR',
        price: null,
        message: 'Request timed out while checking the product link.',
      };
    }
    return {
      status: 'ERROR',
      price: null,
      message: `Unable to reach product URL: ${err.message}`,
    };
  } finally {
    clearTimeout(timer);
  }
};
