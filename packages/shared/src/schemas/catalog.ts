import { z } from 'zod';
import { PRODUCT_SORTS } from '../constants/notifications';
import {
  booleanQuery,
  imageSchema,
  objectIdSchema,
  optionalText,
  paiseSchema,
  plainText,
  seoSchema,
} from './common';

export const PACK_UNITS = ['g', 'kg', 'ml', 'l', 'pcs'] as const;
export type PackUnit = (typeof PACK_UNITS)[number];

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens')
  .max(80);

export const variantInputSchema = z
  .strictObject({
    _id: objectIdSchema.optional(),
    sku: z
      .string()
      .trim()
      .toUpperCase()
      // Optional: left blank, the API assigns one so stock and orders can still reference it.
      .regex(/^(?:[A-Z0-9][A-Z0-9\-_]{1,39})?$/, 'SKU: 2-40 letters, numbers, - or _')
      .default(''),
    packSize: z.strictObject({
      value: z.number().positive().max(100_000),
      unit: z.enum(PACK_UNITS),
    }),
    price: paiseSchema.refine((v) => v > 0, 'Price must be greater than zero'),
    salePrice: paiseSchema.nullable().optional(),
    stock: z.number().int().min(0).max(1_000_000),
    lowStockThreshold: z.number().int().min(0).max(10_000).default(5),
    isActive: z.boolean().default(true),
  })
  .refine((v) => v.salePrice == null || v.salePrice < v.price, {
    message: 'Sale price must be lower than the regular price',
    path: ['salePrice'],
  });
export type VariantInput = z.infer<typeof variantInputSchema>;

export const productInputSchema = z
  .strictObject({
    name: plainText(120, 2),
    slug: slugSchema.optional(),
    shortDescription: plainText(220).default(''),
    description: plainText(5000).default(''),
    ingredients: z.array(plainText(80, 1)).max(60).default([]),
    highlights: z.array(plainText(120, 1)).max(10).default([]),
    storage: optionalText(300),
    shelfLife: optionalText(120),
    categoryId: objectIdSchema,
    images: z.array(imageSchema).max(12).default([]),
    variants: z.array(variantInputSchema).min(1, 'Add at least one pack size').max(20),
    isActive: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    isBestSeller: z.boolean().default(false),
    showOnHomepage: z.boolean().default(false),
    homepageOrder: z.number().int().min(0).max(10_000).default(0),
    sortOrder: z.number().int().min(0).max(10_000).default(0),
    tags: z.array(plainText(40, 1)).max(20).default([]),
    seo: seoSchema.prefault({}),
  })
  .refine((p) => { const skus = p.variants.map((v) => v.sku).filter(Boolean); return new Set(skus).size === skus.length; }, {
    message: 'Each pack size needs a unique SKU',
    path: ['variants'],
  });
export type ProductInput = z.infer<typeof productInputSchema>;

export const categoryInputSchema = z.strictObject({
  name: plainText(80, 2),
  slug: slugSchema.optional(),
  description: plainText(600).default(''),
  image: imageSchema.nullable().default(null),
  sortOrder: z.number().int().min(0).max(10_000).default(0),
  isActive: z.boolean().default(true),
  seo: seoSchema.prefault({}),
});
export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const productListQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  category: slugSchema.optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  pack: z
    .string()
    .regex(/^\d+(\.\d+)?(g|kg|ml|l|pcs)$/)
    .optional(),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  inStock: booleanQuery.optional(),
  sort: z.enum(PRODUCT_SORTS).default('newest'),
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(48).default(12),
});
export type ProductListQuery = z.infer<typeof productListQuerySchema>;

export const adminProductListQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  category: objectIdSchema.optional(),
  status: z.enum(['active', 'inactive', 'archived', 'all']).default('all'),
  stock: z.enum(['low', 'out', 'all']).default('all'),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
