import { z } from 'zod';
import { PRODUCT_STATUS } from '../config/constants.js';

const objectIdRegex = /^[a-f\d]{24}$/i;

const nullableObjectId = z
  .string()
  .regex(objectIdRegex, 'Invalid ID format')
  .optional()
  .nullable()
  .or(z.literal('').transform(() => null));

const imageItemSchema = z.object({
  url: z
    .string()
    .trim()
    .refine((v) => /^https?:\/\/.+/i.test(v), 'Image URL must be a valid http or https URL'),
  publicId: z.string().optional().default(''),
  alt: z.string().trim().max(200).optional().default(''),
  isPrimary: z.boolean().optional().default(false),
  sortOrder: z.coerce.number().int().min(0).optional().default(0),
});

const specItemSchema = z.object({
  label: z.string().trim().min(1).max(100),
  value: z.string().trim().min(1).max(500),
});

const nullablePrice = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === null || val === undefined || val === '') return null;
    const num = Number(val);
    return Number.isFinite(num) ? num : NaN;
  })
  .refine((val) => val === null || (typeof val === 'number' && !Number.isNaN(val) && val >= 0), {
    message: 'Price must be a non-negative number',
  });

export const createProductSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(200),
  slug: z.string().trim().max(160).optional(),
  shortDescription: z.string().trim().max(500).optional().default(''),
  description: z.string().trim().max(15000).optional().default(''),
  images: z.array(imageItemSchema).max(12).optional().default([]),
  category: z.string().regex(objectIdRegex, 'Valid category is required'),
  subcategory: nullableObjectId,
  brand: nullableObjectId,
  tags: z.array(z.string().trim().max(50)).max(30).optional().default([]),
  currency: z.string().trim().max(5).optional().default('INR'),
  regularPrice: nullablePrice,
  currentPrice: nullablePrice,
  specifications: z.array(specItemSchema).max(50).optional().default([]),
  highlights: z.array(z.string().trim().max(300)).max(20).optional().default([]),
  status: z
    .enum([PRODUCT_STATUS.DRAFT, PRODUCT_STATUS.PENDING_APPROVAL, PRODUCT_STATUS.PUBLISHED])
    .optional()
    .default(PRODUCT_STATUS.DRAFT),
  isFeatured: z.boolean().optional().default(false),
  isAvailable: z.boolean().optional().default(true),
  seo: z
    .object({
      title: z.string().trim().max(160).optional().default(''),
      description: z.string().trim().max(320).optional().default(''),
      keywords: z.array(z.string().trim().max(50)).max(20).optional().default([]),
    })
    .optional()
    .default({ title: '', description: '', keywords: [] }),
});

export const updateProductSchema = createProductSchema
  .extend({
    status: z.enum(Object.values(PRODUCT_STATUS)).optional(),
  })
  .partial();

export const rejectProductSchema = z.object({
  reason: z.string().trim().min(3, 'Please provide a rejection reason').max(1000),
});

export const publishToggleSchema = z.object({
  publish: z.boolean(),
});

export const featuredToggleSchema = z.object({
  isFeatured: z.boolean(),
});

export const productIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid product ID'),
});
