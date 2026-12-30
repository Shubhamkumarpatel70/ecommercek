export const validateRuntimeEnv = () => {
  const isProd = process.env.NODE_ENV === 'production';
  const errors = [];
  const warnings = [];

  if (!process.env.MONGODB_URI) {
    errors.push('MONGODB_URI is required.');
  }

  const accessSecret = process.env.JWT_ACCESS_SECRET || '';
  const refreshSecret = process.env.JWT_REFRESH_SECRET || '';

  if (accessSecret.length < 16) {
    errors.push('JWT_ACCESS_SECRET must be set and at least 16 characters long.');
  }
  if (refreshSecret.length < 16) {
    errors.push('JWT_REFRESH_SECRET must be set and at least 16 characters long.');
  }
  if (accessSecret && refreshSecret && accessSecret === refreshSecret) {
    const msg = 'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET should be different values.';
    if (isProd) errors.push(msg);
    else warnings.push(msg);
  }

  const looksPlaceholder = (val) => /change_this|example|placeholder|changeme/i.test(val);
  if (isProd && (looksPlaceholder(accessSecret) || looksPlaceholder(refreshSecret))) {
    errors.push('Replace placeholder JWT secrets before running in production.');
  }

  if (isProd && !process.env.CLIENT_URL) {
    errors.push('CLIENT_URL must be set in production for strict CORS and redirects.');
  }

  if (
    isProd &&
    process.env.COOKIE_SAME_SITE === 'none' &&
    process.env.COOKIE_SECURE !== 'true'
  ) {
    errors.push('COOKIE_SECURE=true is required when COOKIE_SAME_SITE=none.');
  }

  warnings.forEach((w) => console.warn(`[ENV WARNING] ${w}`));

  if (errors.length > 0) {
    throw new Error(`Environment configuration error:\n  - ${errors.join('\n  - ')}`);
  }
};
