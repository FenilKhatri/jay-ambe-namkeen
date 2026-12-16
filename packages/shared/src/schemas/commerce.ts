import { z } from 'zod';
import {
  FEEDBACK_KINDS,
  PAYMENT_METHODS,
  RETURN_KINDS,
  RETURN_REASONS,
  RETURN_STATUSES,
  ORDER_STATUSES,
} from '../constants/orders';
import {
  geoPointSchema,
  imageSchema,
  indianMobileSchema,
  objectIdSchema,
  optionalText,
  paiseSchema,
  pincodeSchema,
  plainText,
} from './common';

export const MAX_CART_QUANTITY = 50;

export const addToCartSchema = z.strictObject({
  productId: objectIdSchema,
  variantId: objectIdSchema,
  quantity: z.number().int().min(1).max(MAX_CART_QUANTITY).default(1),
});
export type AddToCartInput = z.infer<typeof addToCartSchema>;

/** Cart kept in the browser before sign-in: the API prices it but stores nothing. */
export const MAX_GUEST_CART_LINES = 30;
export const guestCartPreviewSchema = z.strictObject({
  items: z
    .array(
      z.strictObject({
        productId: objectIdSchema,
        variantId: objectIdSchema,
        quantity: z.number().int().min(1).max(MAX_CART_QUANTITY),
      }),
    )
    .max(MAX_GUEST_CART_LINES),
});
export type GuestCartPreviewInput = z.infer<typeof guestCartPreviewSchema>;

export const setCartQuantitySchema = z.strictObject({
  quantity: z.number().int().min(0).max(MAX_CART_QUANTITY),
});

export const applyCouponSchema = z.strictObject({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{3,24}$/, 'Enter a valid coupon code'),
});

export const wishlistToggleSchema = z.strictObject({ productId: objectIdSchema });

export const addressInputSchema = z.strictObject({
  label: plainText(30).default('Home'),
  fullName: plainText(80, 2),
  phone: indianMobileSchema,
  whatsapp: indianMobileSchema.optional().or(z.literal('').transform(() => undefined)),
  line1: plainText(160, 3),
  line2: optionalText(160),
  area: plainText(80, 2),
  // A PIN code typed into City slipped through before; a real city name always has letters.
  city: plainText(60, 2).regex(/\p{L}/u, 'Enter the city name, not the PIN code'),
  state: plainText(60, 2).default('Gujarat'),
  pincode: pincodeSchema,
  landmark: optionalText(120),
  location: geoPointSchema.nullable().optional(),
  isDefault: z.boolean().default(false),
});
export type AddressInput = z.infer<typeof addressInputSchema>;

export const checkoutSchema = z.strictObject({
  addressId: objectIdSchema,
  preferredPaymentMethod: z.enum(PAYMENT_METHODS).nullable().default(null),
  couponCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{3,24}$/)
    .optional(),
  instructions: optionalText(1000),
  idempotencyKey: z.uuid(),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const orderStatusUpdateSchema = z.strictObject({
  status: z.enum(ORDER_STATUSES),
  remarks: optionalText(500),
});

export const confirmPaymentSchema = z.strictObject({
  method: z.enum(PAYMENT_METHODS),
  amountReceived: paiseSchema,
  reference: optionalText(80),
  remarks: optionalText(300),
});
export type ConfirmPaymentInput = z.infer<typeof confirmPaymentSchema>;

export const cancelOrderSchema = z.strictObject({
  reason: plainText(500, 3),
});

export const updateOrderInstructionsSchema = z.strictObject({
  instructions: plainText(1000),
});

export const adminOrderListQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  status: z.enum([...ORDER_STATUSES, 'all']).default('all'),
  payment: z.enum(['pending', 'paid', 'all']).default('all'),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const couponInputSchema = z
  .strictObject({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,24}$/, '3-24 letters, numbers, - or _'),
    description: plainText(200).default(''),
    discountType: z.enum(['percentage', 'fixed']),
    value: z.number().int().positive(),
    maxDiscount: paiseSchema.nullable().default(null),
    minOrderAmount: paiseSchema.default(0),
    startsAt: z.iso.datetime({ offset: true }).nullable().default(null),
    expiresAt: z.iso.datetime({ offset: true }).nullable().default(null),
    usageLimit: z.number().int().positive().nullable().default(null),
    perUserLimit: z.number().int().positive().default(1),
    isActive: z.boolean().default(true),
  })
  .refine((c) => c.discountType !== 'percentage' || c.value <= 100, {
    message: 'Percentage must be between 1 and 100',
    path: ['value'],
  })
  .refine((c) => !c.startsAt || !c.expiresAt || new Date(c.startsAt) < new Date(c.expiresAt), {
    message: 'Expiry must be after the start date',
    path: ['expiresAt'],
  });
export type CouponInput = z.infer<typeof couponInputSchema>;

export const serviceAreaInputSchema = z.strictObject({
  pincode: pincodeSchema,
  locality: plainText(80, 2),
  city: plainText(60, 2).regex(/\p{L}/u, 'Enter the city name, not the PIN code'),
  isActive: z.boolean().default(true),
  deliveryChargeOverride: paiseSchema.nullable().default(null),
  notes: optionalText(300),
});
export type ServiceAreaInput = z.infer<typeof serviceAreaInputSchema>;

export const reviewInputSchema = z.strictObject({
  rating: z.number().int().min(1).max(5),
  title: optionalText(100),
  body: plainText(2000, 10),
  orderId: objectIdSchema,
});
export type ReviewInput = z.infer<typeof reviewInputSchema>;

export const feedbackInputSchema = z.strictObject({
  kind: z.enum(FEEDBACK_KINDS),
  rating: z.number().int().min(1).max(5),
  comment: optionalText(1500),
});
export type FeedbackInput = z.infer<typeof feedbackInputSchema>;

export const returnRequestSchema = z.strictObject({
  kind: z.enum(RETURN_KINDS),
  reason: z.enum(RETURN_REASONS),
  details: plainText(1500, 10),
  items: z
    .array(
      z.strictObject({
        itemId: objectIdSchema,
        quantity: z.number().int().min(1).max(MAX_CART_QUANTITY),
      }),
    )
    .min(1, 'Select at least one item')
    .max(50),
  images: z.array(imageSchema).max(4).default([]),
});
export type ReturnRequestInput = z.infer<typeof returnRequestSchema>;

export const returnDecisionSchema = z.strictObject({
  status: z.enum(RETURN_STATUSES).exclude(['requested']),
  resolutionNote: optionalText(800),
  restock: z.boolean().default(false),
});
