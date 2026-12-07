import type { ClientSession, Types } from 'mongoose';
import { ORDER_STATUS_LABELS, SOCKET_EVENTS, type OrderStatus } from '@jan/shared';
import { Product } from '../../models/catalog';
import type { IOrder } from '../../models/commerce';
import { releaseCoupon } from '../cart/coupon.service';
import { refreshStockFlags } from '../catalog/catalog.service';
import { notifyUser } from '../notifications/notification.service';
import { realtime } from '../realtime/emitter';
import { toOrderSummary } from './order.mapper';

const CUSTOMER_MESSAGES: Partial<Record<OrderStatus, (n: string) => string>> = {
  confirmed: (n) => `Good news — order ${n} is confirmed and will be prepared soon.`,
  processing: (n) => `We're preparing order ${n} now.`,
  packed: (n) => `Order ${n} is packed and ready to leave our kitchen.`,
  out_for_delivery: (n) => `Order ${n} is out for delivery. Keep your phone handy.`,
  delivered: (n) => `Order ${n} has been delivered. Enjoy your snacks!`,
  cancelled: (n) => `Order ${n} has been cancelled.`,
  returned: (n) => `Your return for order ${n} has been completed.`,
  replaced: (n) => `Your replacement for order ${n} has been completed.`,
};

/** Puts stock back for every line of an order exactly once (guarded by `stockRestored`). */
export async function restoreStock(order: IOrder, session: ClientSession): Promise<void> {
  for (const item of order.items) {
    await Product.updateOne(
      { _id: item.productId, 'variants._id': item.variantId },
      { $inc: { 'variants.$.stock': item.quantity, salesCount: -item.quantity } },
      { session },
    );
  }
  await refreshStockFlags(order.items.map((i) => i.productId), session);
  await releaseCoupon(order._id, session);
}

export async function announceStatusChange(order: IOrder, status: OrderStatus, remarks: string | null): Promise<void> {
  const id = order._id.toString();
  const message = CUSTOMER_MESSAGES[status]?.(order.orderNumber) ?? `Order ${order.orderNumber} is now ${ORDER_STATUS_LABELS[status].toLowerCase()}.`;
  await notifyUser(order.customerId, 'customer', {
    type: 'order_status',
    title: `${ORDER_STATUS_LABELS[status]} · ${order.orderNumber}`,
    message: remarks ? `${message} Note: ${remarks}` : message,
    link: `/account/orders/${id}`,
    dedupeKey: `order_status:${id}:${status}:${order.history.length}`,
  });
  const payload = { orderId: id, status, paymentStatus: order.payment.status };
  realtime.toUser(order.customerId.toString(), SOCKET_EVENTS.orderUpdated, payload);
  realtime.toPermission('orders.read', SOCKET_EVENTS.orderUpdated, { ...payload, summary: toOrderSummary(order) });
  realtime.toPermission('dashboard.view', SOCKET_EVENTS.dashboardRefresh, { reason: 'order_updated' });
}

export function historyEntry(from: OrderStatus, to: OrderStatus, actor: { _id: Types.ObjectId; name: string } | null, actorKind: 'customer' | 'admin' | 'system', remarks: string | null) {
  return { from, to, remarks, at: new Date(), actorId: actor?._id ?? null, actorName: actor?.name ?? null, actorKind };
}
