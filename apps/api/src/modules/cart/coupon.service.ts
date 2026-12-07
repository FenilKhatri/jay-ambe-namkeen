import type { ClientSession, Types } from 'mongoose';
import { calculateCouponDiscount, formatPaise } from '@jan/shared';
import { AppError } from '../../lib/errors';
import { Coupon, CouponRedemption, type ICoupon } from '../../models/commerce';

export type CouponCheck = { ok: true; coupon: ICoupon; discount: number } | { ok: false; message: string };

export async function evaluateCoupon(code: string, userId: Types.ObjectId, subtotal: number, session?: ClientSession): Promise<CouponCheck> {
  const coupon = await Coupon.findOne({ code: code.toUpperCase() }).session(session ?? null).lean<ICoupon>();
  const now = new Date();
  if (!coupon || !coupon.isActive) return { ok: false, message: 'This coupon code is not valid' };
  if (coupon.startsAt && coupon.startsAt > now) return { ok: false, message: 'This coupon is not active yet' };
  if (coupon.expiresAt && coupon.expiresAt < now) return { ok: false, message: 'This coupon has expired' };
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) return { ok: false, message: 'This coupon has reached its usage limit' };
  if (subtotal < coupon.minOrderAmount) {
    return { ok: false, message: `Add items worth ${formatPaise(coupon.minOrderAmount - subtotal)} more to use this coupon` };
  }
  const used = await CouponRedemption.countDocuments({ couponId: coupon._id, userId, releasedAt: null }).session(session ?? null);
  if (used >= coupon.perUserLimit) return { ok: false, message: 'You have already used this coupon' };
  const discount = calculateCouponDiscount(subtotal, { discountType: coupon.discountType, value: coupon.value, maxDiscount: coupon.maxDiscount });
  if (discount <= 0) return { ok: false, message: 'This coupon does not apply to your cart' };
  return { ok: true, coupon, discount };
}

/** Atomically claims one use of the coupon inside the order transaction. */
export async function redeemCoupon(coupon: ICoupon, userId: Types.ObjectId, orderId: Types.ObjectId, discount: number, session: ClientSession): Promise<void> {
  const filter: Record<string, unknown> = { _id: coupon._id, isActive: true };
  if (coupon.usageLimit != null) filter.usedCount = { $lt: coupon.usageLimit };
  const claimed = await Coupon.updateOne(filter, { $inc: { usedCount: 1 } }, { session });
  if (claimed.modifiedCount !== 1) throw new AppError('CONFLICT', 'This coupon has just reached its usage limit');
  await CouponRedemption.create([{ couponId: coupon._id, userId, orderId, discount }], { session });
}

export async function releaseCoupon(orderId: Types.ObjectId, session: ClientSession): Promise<void> {
  const redemption = await CouponRedemption.findOneAndUpdate({ orderId, releasedAt: null }, { $set: { releasedAt: new Date() } }, { session }).lean();
  if (redemption) await Coupon.updateOne({ _id: redemption.couponId, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } }, { session });
}
