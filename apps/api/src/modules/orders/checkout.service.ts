import { Types, type ClientSession } from 'mongoose';
import {
  calculatePricing,
  formatOrderNumber,
  formatPaise,
  SOCKET_EVENTS,
  type CheckoutInput,
  type OrderDTO,
} from '@jan/shared';
import { withTransaction } from '../../lib/db';
import { AppError, badRequest, notFound } from '../../lib/errors';
import { CACHE_TAGS, revalidateStorefront } from '../../lib/revalidate';
import { Product } from '../../models/catalog';
import { Cart, Counter, Order, ServiceArea, type ICart, type IOrder, type IOrderItem } from '../../models/commerce';
import { Address, type IAddress, type IUser } from '../../models/user';
import { resolveCartLines } from '../cart/cart.service';
import { evaluateCoupon, redeemCoupon } from '../cart/coupon.service';
import { refreshStockFlags } from '../catalog/catalog.service';
import { notifyAdmins, notifyUser } from '../notifications/notification.service';
import { realtime } from '../realtime/emitter';
import { getSettings } from '../settings/settings.service';
import { toOrderDTO, toOrderSummary } from './order.mapper';

async function nextOrderNumber(session: ClientSession): Promise<string> {
  const counter = await Counter.findOneAndUpdate({ _id: 'order' }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after', session }).lean();
  return formatOrderNumber(counter?.seq ?? 1);
}

/**
 * Places an order. Everything financial is recomputed on the server from live data;
 * the client only supplies *which* saved address, an optional coupon code and notes.
 * Idempotent per (customer, idempotencyKey): retries return the original order.
 */
export async function placeOrder(user: IUser, input: CheckoutInput): Promise<{ order: OrderDTO; created: boolean }> {
  const existing = await Order.findOne({ customerId: user._id, idempotencyKey: input.idempotencyKey }).lean<IOrder>();
  if (existing) return { order: toOrderDTO(existing), created: false };

  const settings = await getSettings();
  if (!settings.delivery.deliveryEnabled) throw new AppError('SERVICE_UNAVAILABLE', 'We are not accepting orders right now. Please check back soon.');

  const address = await Address.findOne({ _id: input.addressId, userId: user._id }).lean<IAddress>();
  if (!address) throw notFound('Address');
  const area = await ServiceArea.findOne({ pincode: address.pincode, isActive: true }).lean();
  if (!area) {
    throw badRequest(`Sorry, we don't deliver to PIN code ${address.pincode} yet.`, { addressId: 'This address is outside our delivery area' });
  }

  let order: IOrder;
  try {
    order = await withTransaction(async (session) => {
      const cart = await Cart.findOne({ userId: user._id }).session(session).lean<ICart>();
      if (!cart || cart.items.length === 0) throw badRequest('Your cart is empty');
      const lines = await resolveCartLines(cart);
      const blocked = lines.find((l) => l.dto.issue !== null);
      if (blocked) throw new AppError('OUT_OF_STOCK', `${blocked.dto.name} (${blocked.dto.packLabel}) is no longer available in that quantity. Please review your cart.`);
      if (lines.length === 0) throw badRequest('Your cart is empty');

      // Atomic, conditional stock decrement: fails if another order took the stock first.
      for (const line of lines) {
        const res = await Product.updateOne(
          { _id: line.product._id, status: 'active', variants: { $elemMatch: { _id: line.variant._id, isActive: true, stock: { $gte: line.quantity } } } },
          { $inc: { 'variants.$.stock': -line.quantity, salesCount: line.quantity } },
          { session },
        );
        if (res.modifiedCount !== 1) throw new AppError('OUT_OF_STOCK', `${line.dto.name} (${line.dto.packLabel}) just sold out. Please review your cart.`);
      }
      await refreshStockFlags(lines.map((l) => l.product._id), session);

      const rules = {
        freeDeliveryThreshold: settings.delivery.freeDeliveryThreshold,
        deliveryCharge: area.deliveryChargeOverride ?? settings.delivery.deliveryCharge,
      };
      const pricingLines = lines.map((l) => ({ mrp: l.dto.mrp, unitPrice: l.dto.unitPrice, quantity: l.quantity }));
      const base = calculatePricing(pricingLines, rules);
      if (base.merchandiseSubtotal < settings.delivery.minimumOrderAmount) {
        throw badRequest(`The minimum order value is ${formatPaise(settings.delivery.minimumOrderAmount)}`);
      }

      const couponCode = input.couponCode ?? cart.couponCode ?? null;
      let coupon = null;
      if (couponCode) {
        const check = await evaluateCoupon(couponCode, user._id, base.merchandiseSubtotal, session);
        if (!check.ok) throw badRequest(check.message, { couponCode: check.message });
        coupon = check;
      }
      const pricing = coupon
        ? calculatePricing(pricingLines, rules, { discountType: coupon.coupon.discountType, value: coupon.coupon.value, maxDiscount: coupon.coupon.maxDiscount })
        : base;

      const orderId = new Types.ObjectId();
      const items: Omit<IOrderItem, '_id'>[] = lines.map((l) => ({
        productId: l.product._id,
        variantId: l.variant._id,
        name: l.product.name,
        slug: l.product.slug,
        sku: l.variant.sku,
        packSize: l.variant.packSize,
        packLabel: l.dto.packLabel,
        image: l.product.images[0] ?? null,
        mrp: l.dto.mrp,
        unitPrice: l.dto.unitPrice,
        quantity: l.quantity,
        lineTotal: l.dto.unitPrice * l.quantity,
      }));

      if (coupon) await redeemCoupon(coupon.coupon, user._id, orderId, pricing.couponDiscount, session);

      const [created] = await Order.create(
        [
          {
            _id: orderId,
            orderNumber: await nextOrderNumber(session),
            customerId: user._id,
            idempotencyKey: input.idempotencyKey,
            status: 'new',
            items,
            pricing: {
              mrpTotal: pricing.mrpTotal,
              productDiscount: pricing.productDiscount,
              merchandiseSubtotal: pricing.merchandiseSubtotal,
              couponDiscount: pricing.couponDiscount,
              deliveryCharge: pricing.deliveryCharge,
              total: pricing.total,
            },
            coupon: coupon ? { code: coupon.coupon.code, discount: pricing.couponDiscount, couponId: coupon.coupon._id } : null,
            address: {
              fullName: address.fullName,
              phone: address.phone,
              whatsapp: address.whatsapp,
              line1: address.line1,
              line2: address.line2,
              area: address.area,
              city: address.city,
              state: address.state,
              pincode: address.pincode,
              landmark: address.landmark,
              location: address.location,
            },
            serviceAreaId: area._id,
            instructions: input.instructions ?? null,
            payment: { status: 'pending', preferredMethod: input.preferredPaymentMethod },
            history: [{ from: null, to: 'new', remarks: null, at: new Date(), actorId: user._id, actorName: user.name, actorKind: 'customer' }],
          },
        ],
        { session },
      );
      await Cart.updateOne({ userId: user._id }, { $set: { items: [], couponCode: null } }, { session });
      if (!created) throw new Error('Order creation failed');
      return created.toObject<IOrder>();
    });
  } catch (err) {
    // A concurrent duplicate submission lost the race on the unique idempotency index.
    if (typeof err === 'object' && err && 'code' in err && (err as { code: unknown }).code === 11000) {
      const dup = await Order.findOne({ customerId: user._id, idempotencyKey: input.idempotencyKey }).lean<IOrder>();
      if (dup) return { order: toOrderDTO(dup), created: false };
    }
    throw err;
  }

  void afterOrderPlaced(order, user);
  return { order: toOrderDTO(order), created: true };
}

async function afterOrderPlaced(order: IOrder, user: IUser): Promise<void> {
  const id = order._id.toString();
  revalidateStorefront([CACHE_TAGS.catalog, CACHE_TAGS.home, ...order.items.map((i) => CACHE_TAGS.product(i.slug))]);
  await notifyUser(user._id, 'customer', {
    type: 'order_status',
    title: `Order ${order.orderNumber} placed`,
    message: `Thank you! We've received your order of ${formatPaise(order.pricing.total)}. We'll confirm it shortly.`,
    link: `/account/orders/${id}`,
    dedupeKey: `order_placed:${id}`,
  });
  await notifyAdmins(
    {
      type: 'order_placed',
      title: `New order ${order.orderNumber}`,
      message: `${order.address.fullName} · ${order.items.length} item(s) · ${formatPaise(order.pricing.total)} · ${order.address.area}`,
      link: `/admin/orders/${id}`,
      dedupeKey: `order_placed:${id}`,
    },
    'orders.read',
  );
  if (order.instructions) {
    await notifyAdmins(
      {
        type: 'order_note',
        title: `Delivery note on ${order.orderNumber}`,
        message: order.instructions.slice(0, 200),
        link: `/admin/orders/${id}`,
        dedupeKey: `order_note:${id}:initial`,
      },
      'orders.read',
    );
  }
  realtime.toPermission('orders.read', SOCKET_EVENTS.orderCreated, toOrderSummary(order, { id: user._id.toString(), name: user.name, phone: order.address.phone }));
  realtime.toPermission('dashboard.view', SOCKET_EVENTS.dashboardRefresh, { reason: 'order_created' });
}
