import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;

const httpUrlSchema = z
  .string()
  .trim()
  .refine((val) => {
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'Affiliate URL must be a valid http or https URL');

const optionalPrice = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === null || val === undefined || val === '') return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : NaN;
  })
  .refine((val) => val === null || (!Number.isNaN(val) && val >= 0), {
    message: 'Price must be a non-negative number',
  });

export const createAffiliateLinkSchema = z.object({
  productId: z.string().regex(objectIdRegex, 'Valid product ID is required'),
  marketplaceName: z.string().trim().min(2, 'Marketplace name is required').max(80),
  affiliateUrl: httpUrlSchema,
  buttonText: z.string().trim().min(1).max(60).optional().default('View Deal'),
  priceOnMarketplace: optionalPrice,
  isActive: z.boolean().optional().default(true),
  isPrimary: z.boolean().optional().default(false),
});

export const updateAffiliateLinkSchema = createAffiliateLinkSchema
  .omit({ productId: true })
  .partial();

export const linkIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid affiliate link ID'),
});

export const productIdParamSchema = z.object({
  productId: z.string().regex(objectIdRegex, 'Invalid product ID'),
});

export const importProductUrlSchema = z.object({
  url: httpUrlSchema,
});
