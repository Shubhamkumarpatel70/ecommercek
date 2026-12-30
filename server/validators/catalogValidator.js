import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;
const optionalObjectId = z
  .string()
  .regex(objectIdRegex, 'Invalid ID format')
  .optional()
  .nullable()
  .or(z.literal('').transform(() => null));

const safeUrlOrEmpty = z
  .string()
  .trim()
  .refine(
    (val) => !val || /^https?:\/\/.+/i.test(val),
    'Must be a valid http or https URL'
  )
  .optional()
  .default('');

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(100),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(1000).optional().default(''),
  imageUrl: safeUrlOrEmpty,
  parentCategory: optionalObjectId,
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
});

export const updateCategorySchema = createCategorySchema.partial();

export const createBrandSchema = z.object({
  name: z.string().trim().min(2, 'Brand name is required').max(100),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(1000).optional().default(''),
  logoUrl: safeUrlOrEmpty,
  websiteUrl: safeUrlOrEmpty,
  isActive: z.boolean().optional().default(true),
});

export const updateBrandSchema = createBrandSchema.partial();

export const objectIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid ID format'),
});
