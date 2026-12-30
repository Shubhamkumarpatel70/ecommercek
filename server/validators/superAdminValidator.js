import { z } from 'zod';
import { ALL_PERMISSIONS } from '../config/constants.js';

const objectIdRegex = /^[a-f\d]{24}$/i;

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password cannot exceed 128 characters')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter')
  .regex(/[0-9]/, 'Password must include at least one number');

const permissionsArraySchema = z
  .array(z.enum([...ALL_PERMISSIONS]))
  .default([])
  .transform((arr) => [...new Set(arr)]);

export const objectIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid ID format'),
});

export const createAdminSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: strongPasswordSchema,
  phone: z.string().trim().max(30).optional().default(''),
  bio: z.string().trim().max(500).optional().default(''),
  permissions: permissionsArraySchema,
  isActive: z.boolean().optional().default(true),
});

export const updateAdminSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  phone: z.string().trim().max(30).optional(),
  bio: z.string().trim().max(500).optional(),
  permissions: z
    .array(z.enum([...ALL_PERMISSIONS]))
    .transform((arr) => [...new Set(arr)])
    .optional(),
});

export const updatePermissionsSchema = z.object({
  permissions: z
    .array(z.enum([...ALL_PERMISSIONS]))
    .transform((arr) => [...new Set(arr)]),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']),
  reason: z.string().trim().max(500).optional().default(''),
});

export const resetAdminPasswordSchema = z.object({
  password: strongPasswordSchema,
});
