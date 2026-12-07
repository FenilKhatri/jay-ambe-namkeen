import { z } from 'zod';

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');

/** Trimmed plain text; HTML is never interpreted on render, but we still bound size. */
export const plainText = (max: number, min = 0) =>
  z
    .string()
    .trim()
    .min(min, min > 0 ? 'This field is required' : undefined)
    .max(max, `Must be at most ${max} characters`);

export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be at most ${max} characters`)
    .optional()
    .transform((v) => (v === '' ? undefined : v));

export const indianMobileSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, '').replace(/^(\+91|0)/, ''))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'));

export const pincodeSchema = z
  .string()
  .trim()
  .regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit PIN code');

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address').max(254));

/** Money in paise. */
export const paiseSchema = z.number().int('Amount must be a whole number of paise').min(0).max(10_000_000_00);

/**
 * Internal application link. Only same-site absolute paths are allowed to prevent
 * open redirects and javascript: URLs in admin-authored links.
 */
export const internalLinkSchema = z
  .string()
  .trim()
  .max(300)
  .regex(/^\/(?!\/)[A-Za-z0-9\-._~/?#[\]@!$&'()*+,;=%]*$/, 'Link must be a path starting with /');

export const httpsUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((v) => {
    try {
      return new URL(v).protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Enter a valid URL starting with https://');

export const imageSchema = z.strictObject({
  url: z
    .string()
    .trim()
    .max(600)
    // https (Cloudinary), local dev uploads, or static assets shipped with the storefront.
    .refine((v) => /^https:\/\//i.test(v) || /^\/(uploads|images)\/[\w\-./]+$/.test(v), 'Invalid image URL'),
  publicId: z.string().trim().max(300).optional(),
  alt: plainText(160).default(''),
});
export type ImageInput = z.infer<typeof imageSchema>;

export const geoPointSchema = z.strictObject({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const booleanQuery = z
  .enum(['true', 'false', '1', '0'])
  .transform((v) => v === 'true' || v === '1');

export const seoSchema = z.strictObject({
  title: optionalText(70),
  description: optionalText(170),
});
