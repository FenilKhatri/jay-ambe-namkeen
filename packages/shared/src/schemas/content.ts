import { z } from 'zod';
import { HOMEPAGE_SECTION_KEYS } from '../constants/notifications';
import {
  emailSchema,
  httpsUrlSchema,
  imageSchema,
  indianMobileSchema,
  internalLinkSchema,
  objectIdSchema,
  optionalText,
  paiseSchema,
  plainText,
} from './common';

export const bannerInputSchema = z.strictObject({
  eyebrow: optionalText(60),
  headline: plainText(120, 2),
  accent: optionalText(60),
  description: plainText(300).default(''),
  image: imageSchema,
  mobileImage: imageSchema.nullable().default(null),
  ctaLabel: plainText(30, 2).default('Shop now'),
  ctaHref: internalLinkSchema.default('/products'),
  secondaryCtaLabel: optionalText(30),
  secondaryCtaHref: internalLinkSchema.optional(),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true),
});
export type BannerInput = z.infer<typeof bannerInputSchema>;

export const contentItemSchema = z.strictObject({
  title: plainText(80, 1),
  description: plainText(300).default(''),
  icon: z
    .enum(['leaf', 'award', 'gem', 'handshake', 'heart', 'package', 'truck', 'smile', 'flame', 'shield', 'search', 'cart', 'clipboard', 'bag', 'wallet'])
    .default('leaf'),
});

export const homepageSectionInputSchema = z.strictObject({
  isVisible: z.boolean(),
  order: z.number().int().min(0).max(100),
  eyebrow: optionalText(60),
  title: optionalText(120),
  accent: optionalText(60),
  subtitle: optionalText(300),
  limit: z.number().int().min(1).max(24).default(8),
  /** Explicit product selection (all_products / best_sellers override). */
  productIds: z.array(objectIdSchema).max(24).default([]),
  /** Explicit review selection for the reviews section. */
  reviewIds: z.array(objectIdSchema).max(12).default([]),
  items: z.array(contentItemSchema).max(8).default([]),
  ctaLabel: optionalText(30),
  ctaHref: internalLinkSchema.optional(),
  image: imageSchema.nullable().default(null),
});
export type HomepageSectionInput = z.infer<typeof homepageSectionInputSchema>;
export const homepageSectionKeySchema = z.enum(HOMEPAGE_SECTION_KEYS);

const optionalHttps = httpsUrlSchema.optional().or(z.literal('').transform(() => undefined));

export const storeSettingsSchema = z.strictObject({
  storeName: plainText(80, 2),
  tagline: plainText(120).default(''),
  description: plainText(500).default(''),
  logo: imageSchema.nullable().default(null),
  favicon: imageSchema.nullable().default(null),
  announcement: optionalText(140),
  seoTitle: plainText(70).default(''),
  seoDescription: plainText(170).default(''),
  /** Enumerated, token-backed preferences — never raw CSS. */
  theme: z
    .strictObject({
      accent: z.enum(['herb', 'olive', 'saffron', 'terracotta']).default('herb'),
      unreadTone: z.enum(['ink', 'accent']).default('ink'),
      readTone: z.enum(['muted', 'soft']).default('muted'),
    })
    .default({ accent: 'herb', unreadTone: 'ink', readTone: 'muted' }),
});
export type StoreSettingsInput = z.infer<typeof storeSettingsSchema>;

export const contactSettingsSchema = z.strictObject({
  phone: indianMobileSchema.optional().or(z.literal('').transform(() => undefined)),
  whatsapp: indianMobileSchema.optional().or(z.literal('').transform(() => undefined)),
  email: emailSchema.optional().or(z.literal('').transform(() => undefined)),
  supportHours: optionalText(120),
  instagram: optionalHttps,
  facebook: optionalHttps,
  youtube: optionalHttps,
  x: optionalHttps,
});
export type ContactSettingsInput = z.infer<typeof contactSettingsSchema>;

export const deliverySettingsSchema = z.strictObject({
  deliveryEnabled: z.boolean().default(true),
  freeDeliveryThreshold: paiseSchema,
  deliveryCharge: paiseSchema,
  minimumOrderAmount: paiseSchema.default(0),
  estimatedDeliveryText: plainText(120).default('Delivered within 24–48 hours'),
  coverageNote: plainText(200).default(''),
});
export type DeliverySettingsInput = z.infer<typeof deliverySettingsSchema>;

export const policySettingsSchema = z.strictObject({
  allowReturns: z.boolean().default(true),
  allowReplacements: z.boolean().default(true),
  returnWindowHours: z.number().int().min(0).max(24 * 30).default(48),
  requireImagesForDamage: z.boolean().default(false),
  policyNote: plainText(1000).default(''),
});
export type PolicySettingsInput = z.infer<typeof policySettingsSchema>;
