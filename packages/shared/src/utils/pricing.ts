/**
 * All money values are integers in paise (1 INR = 100 paise) to avoid floating-point drift.
 *
 * Calculation order (documented in docs/ORDER_FLOW.md):
 *   1. merchandiseSubtotal = Σ unitPrice × quantity   (unitPrice already includes product-level discounts)
 *   2. deliveryCharge      = merchandiseSubtotal ≥ freeDeliveryThreshold ? 0 : deliveryCharge
 *   3. couponDiscount      = coupon applied to merchandiseSubtotal (never below zero)
 *   4. total               = merchandiseSubtotal − couponDiscount + deliveryCharge
 *
 * Delivery eligibility is decided on the merchandise subtotal *before* coupons so that a coupon
 * never unexpectedly adds a delivery fee. The backend is authoritative; the storefront only uses
 * these helpers to display estimates.
 */

export interface DeliveryRules {
  freeDeliveryThreshold: number;
  deliveryCharge: number;
}

export const DEFAULT_DELIVERY_RULES: DeliveryRules = {
  freeDeliveryThreshold: 100_00,
  deliveryCharge: 20_00,
};

export interface CouponRule {
  discountType: 'percentage' | 'fixed';
  /** percentage: 1-100; fixed: paise */
  value: number;
  /** paise; only for percentage coupons */
  maxDiscount?: number | null;
}

export interface PricingLine {
  mrp: number;
  unitPrice: number;
  quantity: number;
}

export interface PricingBreakdown {
  mrpTotal: number;
  productDiscount: number;
  merchandiseSubtotal: number;
  couponDiscount: number;
  deliveryCharge: number;
  total: number;
  amountToFreeDelivery: number;
}

export function effectiveUnitPrice(price: number, salePrice?: number | null): number {
  if (salePrice != null && salePrice > 0 && salePrice < price) return salePrice;
  return price;
}

export function calculateDeliveryCharge(subtotal: number, rules: DeliveryRules): number {
  if (subtotal <= 0) return 0;
  return subtotal >= rules.freeDeliveryThreshold ? 0 : rules.deliveryCharge;
}

export function calculateCouponDiscount(subtotal: number, coupon: CouponRule | null): number {
  if (!coupon || subtotal <= 0) return 0;
  let discount =
    coupon.discountType === 'percentage'
      ? Math.floor((subtotal * coupon.value) / 100)
      : coupon.value;
  if (coupon.discountType === 'percentage' && coupon.maxDiscount != null && coupon.maxDiscount > 0) {
    discount = Math.min(discount, coupon.maxDiscount);
  }
  return Math.max(0, Math.min(discount, subtotal));
}

export function calculatePricing(
  lines: readonly PricingLine[],
  rules: DeliveryRules,
  coupon: CouponRule | null = null,
): PricingBreakdown {
  let mrpTotal = 0;
  let merchandiseSubtotal = 0;
  for (const line of lines) {
    mrpTotal += line.mrp * line.quantity;
    merchandiseSubtotal += line.unitPrice * line.quantity;
  }
  const deliveryCharge = calculateDeliveryCharge(merchandiseSubtotal, rules);
  const couponDiscount = calculateCouponDiscount(merchandiseSubtotal, coupon);
  return {
    mrpTotal,
    productDiscount: mrpTotal - merchandiseSubtotal,
    merchandiseSubtotal,
    couponDiscount,
    deliveryCharge,
    total: merchandiseSubtotal - couponDiscount + deliveryCharge,
    amountToFreeDelivery: Math.max(0, rules.freeDeliveryThreshold - merchandiseSubtotal),
  };
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatPaise(paise: number): string {
  return inrFormatter.format(paise / 100);
}

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  return paise / 100;
}

export function discountPercent(mrp: number, unitPrice: number): number {
  if (mrp <= 0 || unitPrice >= mrp) return 0;
  return Math.round(((mrp - unitPrice) / mrp) * 100);
}
