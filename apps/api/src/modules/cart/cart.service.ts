import { Types } from 'mongoose';
import {
  calculatePricing,
  effectiveUnitPrice,
  formatPackSize,
  MAX_CART_QUANTITY,
  type CartDTO,
  type CartItemDTO,
  type DeliveryRules,
} from '@jan/shared';
import { AppError, badRequest, notFound } from '../../lib/errors';
import { Product, type IProduct, type IVariant } from '../../models/catalog';
import { Cart, type ICart } from '../../models/commerce';
import { getSettings } from '../settings/settings.service';
import { activeCategoryIds } from '../catalog/catalog.service';
import { evaluateCoupon, type CouponCheck } from './coupon.service';

export interface ResolvedCartLine {
  product: IProduct;
  variant: IVariant;
  quantity: number;
  dto: CartItemDTO;
}

type PricedCart = Pick<ICart, 'items' | 'couponCode'>;

async function loadCart(userId: Types.ObjectId): Promise<ICart> {
  const cart = await Cart.findOneAndUpdate({ userId }, { $setOnInsert: { userId, items: [] } }, { upsert: true, returnDocument: 'after' }).lean<ICart>();
  if (!cart) throw new Error('Failed to load cart');
  return cart;
}

/** Re-reads live product data for every cart line; nothing stored in the cart is trusted for pricing. */
export async function resolveCartLines(cart: Pick<ICart, 'items'>): Promise<ResolvedCartLine[]> {
  if (cart.items.length === 0) return [];
  const [products, categoryIds] = await Promise.all([
    Product.find({ _id: { $in: cart.items.map((i) => i.productId) } }).lean<IProduct[]>(),
    activeCategoryIds(),
  ]);
  const activeCats = new Set(categoryIds.map(String));
  const byId = new Map(products.map((p) => [p._id.toString(), p]));
  const lines: ResolvedCartLine[] = [];
  for (const item of cart.items) {
    const product = byId.get(item.productId.toString());
    const variant = product?.variants.find((v) => v._id.equals(item.variantId));
    if (!product || !variant) continue;
    const available = product.status === 'active' && variant.isActive && activeCats.has(product.categoryId.toString());
    const stock = available ? variant.stock : 0;
    const unitPrice = effectiveUnitPrice(variant.price, variant.salePrice);
    const issue: CartItemDTO['issue'] = !available ? 'unavailable' : stock <= 0 ? 'out_of_stock' : item.quantity > stock ? 'insufficient_stock' : null;
    const image = product.images[0];
    lines.push({
      product,
      variant,
      quantity: item.quantity,
      dto: {
        id: item._id.toString(),
        productId: product._id.toString(),
        variantId: variant._id.toString(),
        name: product.name,
        slug: product.slug,
        image: image ? { url: image.url, alt: image.alt || product.name } : null,
        sku: variant.sku,
        packLabel: formatPackSize(variant.packSize.value, variant.packSize.unit),
        mrp: variant.price,
        unitPrice,
        quantity: item.quantity,
        availableQuantity: Math.min(Math.max(stock, 0), MAX_CART_QUANTITY),
        lineTotal: unitPrice * item.quantity,
        issue,
      },
    });
  }
  return lines;
}

export async function buildCartDTO(userId: Types.ObjectId): Promise<CartDTO> {
  return priceCart(await loadCart(userId), userId);
}

/**
 * Prices a cart that lives in a guest's browser, with the same rules as a saved cart (live prices,
 * stock and delivery charges). Nothing is stored; coupons need an account, so none apply here.
 * Repeated pack sizes are merged and quantities capped, so the preview matches what adding the
 * same items after sign-in would give.
 */
export async function buildGuestCartDTO(items: { productId: string; variantId: string; quantity: number }[]): Promise<CartDTO> {
  const merged = new Map<string, ICart['items'][number]>();
  for (const item of items) {
    const existing = merged.get(item.variantId);
    if (existing) existing.quantity = Math.min(existing.quantity + item.quantity, MAX_CART_QUANTITY);
    else {
      const variantId = new Types.ObjectId(item.variantId);
      merged.set(item.variantId, { _id: variantId, productId: new Types.ObjectId(item.productId), variantId, quantity: item.quantity, addedAt: new Date(0) });
    }
  }
  return priceCart({ items: [...merged.values()], couponCode: null }, null);
}

async function priceCart(cart: PricedCart, userId: Types.ObjectId | null): Promise<CartDTO> {
  const settings = await getSettings();
  const lines = await resolveCartLines(cart);
  const purchasable = lines.filter((l) => l.dto.issue === null);
  const rules: DeliveryRules = { freeDeliveryThreshold: settings.delivery.freeDeliveryThreshold, deliveryCharge: settings.delivery.deliveryCharge };
  const pricingLines = purchasable.map((l) => ({ mrp: l.dto.mrp, unitPrice: l.dto.unitPrice, quantity: l.quantity }));
  const base = calculatePricing(pricingLines, rules);

  let couponCheck: CouponCheck | null = null;
  if (userId && cart.couponCode && base.merchandiseSubtotal > 0) couponCheck = await evaluateCoupon(cart.couponCode, userId, base.merchandiseSubtotal);
  const pricing = couponCheck?.ok
    ? calculatePricing(pricingLines, rules, { discountType: couponCheck.coupon.discountType, value: couponCheck.coupon.value, maxDiscount: couponCheck.coupon.maxDiscount })
    : base;

  return {
    items: lines.map((l) => l.dto),
    itemCount: lines.reduce((n, l) => n + l.quantity, 0),
    pricing,
    coupon: couponCheck?.ok ? { code: couponCheck.coupon.code, description: couponCheck.coupon.description, discount: pricing.couponDiscount } : null,
    couponError: couponCheck && !couponCheck.ok ? couponCheck.message : null,
    deliveryRules: rules,
    canCheckout:
      settings.delivery.deliveryEnabled &&
      purchasable.length > 0 &&
      lines.every((l) => l.dto.issue === null) &&
      pricing.merchandiseSubtotal >= settings.delivery.minimumOrderAmount,
  };
}

async function loadPurchasableVariant(productId: string, variantId: string): Promise<{ product: IProduct; variant: IVariant }> {
  const product = await Product.findOne({ _id: productId, status: 'active' }).lean<IProduct>();
  const variant = product?.variants.find((v) => v._id.toString() === variantId && v.isActive);
  if (!product || !variant) throw notFound('Product');
  const activeCats = await activeCategoryIds();
  if (!activeCats.some((c) => c.equals(product.categoryId))) throw notFound('Product');
  return { product, variant };
}

export async function addToCart(userId: Types.ObjectId, productId: string, variantId: string, quantity: number): Promise<CartDTO> {
  const { variant } = await loadPurchasableVariant(productId, variantId);
  if (variant.stock <= 0) throw new AppError('OUT_OF_STOCK', 'This pack is currently out of stock');
  const cart = await loadCart(userId);
  const existing = cart.items.find((i) => i.variantId.equals(variant._id));
  const limit = Math.min(variant.stock, MAX_CART_QUANTITY);
  const desired = Math.min((existing?.quantity ?? 0) + quantity, limit);

  if (existing) {
    await Cart.updateOne({ userId, 'items.variantId': variant._id }, { $set: { 'items.$.quantity': desired } });
  } else {
    // Guarded push: never creates a second row for the same variant, even under concurrency.
    const res = await Cart.updateOne(
      { userId, 'items.variantId': { $ne: variant._id } },
      { $push: { items: { productId: new Types.ObjectId(productId), variantId: variant._id, quantity: desired } } },
    );
    if (res.matchedCount === 0) await Cart.updateOne({ userId, 'items.variantId': variant._id }, { $set: { 'items.$.quantity': desired } });
  }
  return buildCartDTO(userId);
}

export async function setCartQuantity(userId: Types.ObjectId, variantId: string, quantity: number): Promise<CartDTO> {
  const vid = new Types.ObjectId(variantId);
  if (quantity === 0) {
    await Cart.updateOne({ userId }, { $pull: { items: { variantId: vid } } });
    return buildCartDTO(userId);
  }
  const cart = await loadCart(userId);
  const item = cart.items.find((i) => i.variantId.equals(vid));
  if (!item) throw notFound('Cart item');
  const product = await Product.findById(item.productId).lean<IProduct>();
  const variant = product?.variants.find((v) => v._id.equals(vid));
  const stock = variant && variant.isActive && product?.status === 'active' ? variant.stock : 0;
  if (stock <= 0) throw new AppError('OUT_OF_STOCK', 'This pack is currently out of stock');
  if (quantity > stock) throw badRequest(`Only ${Math.min(stock, MAX_CART_QUANTITY)} packs are available`);
  await Cart.updateOne({ userId, 'items.variantId': vid }, { $set: { 'items.$.quantity': Math.min(quantity, MAX_CART_QUANTITY) } });
  return buildCartDTO(userId);
}

export async function applyCartCoupon(userId: Types.ObjectId, code: string): Promise<CartDTO> {
  const current = await buildCartDTO(userId);
  const check = await evaluateCoupon(code, userId, current.pricing.merchandiseSubtotal);
  if (!check.ok) throw badRequest(check.message, { code: check.message });
  await Cart.updateOne({ userId }, { $set: { couponCode: check.coupon.code } });
  return buildCartDTO(userId);
}

export async function removeCartCoupon(userId: Types.ObjectId): Promise<CartDTO> {
  await Cart.updateOne({ userId }, { $set: { couponCode: null } });
  return buildCartDTO(userId);
}

export async function clearCart(userId: Types.ObjectId): Promise<void> {
  await Cart.updateOne({ userId }, { $set: { items: [], couponCode: null } });
}
