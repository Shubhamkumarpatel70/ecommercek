const DANGEROUS_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export const stripMongoOperators = (value) => {
  if (Array.isArray(value)) {
    return value.map(stripMongoOperators);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (DANGEROUS_KEYS.has(key) || key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = stripMongoOperators(val);
    }
    return clean;
  }
  return value;
};

export const sanitizeRequestMiddleware = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = stripMongoOperators(req.body);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = stripMongoOperators(req.params);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = stripMongoOperators(req.query);
  }
  next();
};

export const isSafeHttpUrl = (urlString) => {
  try {
    const parsed = new URL(urlString);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};
