import { Types } from 'mongoose';
import {
  CUSTOMER_CANCELLABLE_STATUSES,
  formatPaise,
  type FeedbackInput,
  type OrderDTO,
  type OrderSummaryDTO,
  type PagedResult,
  type ReturnRequestInput,
} from '@jan/shared';
import { withTransaction } from '../../lib/db';
import { AppError, badRequest, conflict, notFound } from '../../lib/errors';
import { Order, type IOrder } from '../../models/commerce';
import { OrderFeedback, Review, ReturnRequest, type IReturnRequest } from '../../models/engagement';
import type { IUser } from '../../models/user';
import { addToCart } from '../cart/cart.service';
import { notifyAdmins } from '../notifications/notification.service';
import { getSettings } from '../settings/settings.service';
import { assertOwnedUploads } from '../uploads/upload.service';
import { announceStatusChange, historyEntry, restoreStock } from './order-lifecycle';
import { toOrderDTO, toOrderSummary, toReturnDTO } from './order.mapper';

/** Every customer order query is scoped by both id *and* the authenticated customer id. */
async function findOwnedOrder(userId: Types.ObjectId, orderId: string): Promise<IOrder> {
  const order = await Order.findOne({ _id: orderId, customerId: userId }).lean<IOrder>();
  if (!order) throw notFound('Order');
  return order;
}

export async function listMyOrders(userId: Types.ObjectId, page: number, limit: number): Promise<PagedResult<OrderSummaryDTO>> {
  const [items, total] = await Promise.all([
    Order.find({ customerId: userId }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean<IOrder[]>(),
    Order.countDocuments({ customerId: userId }),
  ]);
  return { items: items.map((o) => toOrderSummary(o)), page, limit, total, totalPages: Math.ceil(total / limit) };
}

export async function getMyOrder(userId: Types.ObjectId, orderId: string): Promise<OrderDTO> {
  const order = await findOwnedOrder(userId, orderId);
  const [feedback, returns, reviews] = await Promise.all([
    OrderFeedback.find({ orderId: order._id }).lean(),
    ReturnRequest.find({ orderId: order._id }).sort({ createdAt: -1 }).lean<IReturnRequest[]>(),
    Review.find({ userId, productId: { $in: order.items.map((i) => i.productId) } }).select('productId').lean(),
  ]);
  return toOrderDTO(order, { feedback, returns, reviewedProductIds: new Set(reviews.map((r) => r.productId.toString())) });
}

export async function cancelMyOrder(user: IUser, orderId: string, reason: string): Promise<OrderDTO> {
  const order = await findOwnedOrder(user._id, orderId);
  if (!CUSTOMER_CANCELLABLE_STATUSES.includes(order.status)) {
    throw badRequest('This order can no longer be cancelled online. Please contact support.');
  }
  const updated = await withTransaction(async (session) => {
    const res = await Order.findOneAndUpdate(
      { _id: order._id, customerId: user._id, status: { $in: CUSTOMER_CANCELLABLE_STATUSES }, stockRestored: false },
      {
        $set: { status: 'cancelled', cancelReason: reason, stockRestored: true, 'payment.status': 'void' },
        $push: { history: historyEntry(order.status, 'cancelled', user, 'customer', reason) },
      },
      { returnDocument: 'after', session },
    ).lean<IOrder>();
    if (!res) throw conflict('The order status changed. Please refresh and try again.');
    await restoreStock(res, session);
    return res;
  });
  await announceStatusChange(updated, 'cancelled', null);
  await notifyAdmins(
    {
      type: 'order_cancel_requested',
      title: `Order ${updated.orderNumber} cancelled by customer`,
      message: `${user.name}: â€œ${reason.slice(0, 160)}â€`,
      link: `/admin/orders/${updated._id.toString()}`,
      dedupeKey: `order_cancelled:${updated._id.toString()}`,
    },
    'orders.read',
  );
  return getMyOrder(user._id, orderId);
}

export async function updateMyInstructions(user: IUser, orderId: string, instructions: string): Promise<OrderDTO> {
  const order = await findOwnedOrder(user._id, orderId);
  if (!['new', 'confirmed', 'processing'].includes(order.status)) throw badRequest('Instructions can no longer be changed for this order');
  if ((order.instructions ?? '') === instructions) return getMyOrder(user._id, orderId);
  await Order.updateOne({ _id: order._id, customerId: user._id }, { $set: { instructions: instructions || null } });
  await notifyAdmins(
    {
      type: 'order_note',
      title: `Instructions updated on ${order.orderNumber}`,
      message: instructions ? instructions.slice(0, 200) : 'The customer removed their delivery instructions.',
      link: `/admin/orders/${order._id.toString()}`,
      dedupeKey: `order_note:${order._id.toString()}:${Date.now()}`,
    },
    'orders.read',
  );
  return getMyOrder(user._id, orderId);
}

export async function reorder(user: IUser, orderId: string, itemId?: string): Promise<{ added: number; skipped: string[] }> {
  const order = await findOwnedOrder(user._id, orderId);
  const items = itemId ? order.items.filter((i) => i._id.toString() === itemId) : order.items;
  if (items.length === 0) throw notFound('Order item');
  let added = 0;
  const skipped: string[] = [];
  for (const item of items) {
    try {
      await addToCart(user._id, item.productId.toString(), item.variantId.toString(), item.quantity);
      added += 1;
    } catch {
      skipped.push(`${item.name} (${item.packLabel})`);
    }
  }
  return { added, skipped };
}

const FEEDBACK_ELIGIBLE = ['delivered', 'return_requested', 'replacement_requested', 'returned', 'replaced'];

export async function submitFeedback(user: IUser, orderId: string, input: FeedbackInput): Promise<OrderDTO> {
  const order = await findOwnedOrder(user._id, orderId);
  if (!FEEDBACK_ELIGIBLE.includes(order.status)) throw badRequest('You can leave feedback once your order is delivered');
  const exists = await OrderFeedback.exists({ orderId: order._id, kind: input.kind });
  if (exists) throw badRequest('You have already submitted this feedback');
  await OrderFeedback.create({ orderId: order._id, userId: user._id, kind: input.kind, rating: input.rating, comment: input.comment ?? null });
  const typeMap = { order: 'product_review', seller: 'seller_feedback', delivery: 'delivery_feedback' } as const;
  const label = { order: 'Order rating', seller: 'Seller feedback', delivery: 'Delivery feedback' }[input.kind];
  await notifyAdmins(
    {
      type: typeMap[input.kind],
      title: `${label}: ${input.rating}â˜… on ${order.orderNumber}`,
      message: input.comment ? `${user.name}: â€œ${input.comment.slice(0, 160)}â€` : `${user.name} rated ${input.rating} out of 5.`,
      link: `/admin/orders/${order._id.toString()}`,
      dedupeKey: `feedback:${order._id.toString()}:${input.kind}`,
    },
    'orders.read',
  );
  return getMyOrder(user._id, orderId);
}

export async function requestReturn(user: IUser, orderId: string, input: ReturnRequestInput): Promise<OrderDTO> {
  const [order, settings] = await Promise.all([findOwnedOrder(user._id, orderId), getSettings()]);
  const policy = settings.policy;
  if (input.kind === 'return' && !policy.allowReturns) throw badRequest('Returns are not available at the moment');
  if (input.kind === 'replacement' && !policy.allowReplacements) throw badRequest('Replacements are not available at the moment');
  if (order.status !== 'delivered') throw badRequest('Returns and replacements can be requested for delivered orders only');
  if (!order.returnEligibleUntil || order.returnEligibleUntil < new Date()) {
    throw badRequest(`The ${policy.returnWindowHours}-hour window for this order has passed. Please contact support.`);
  }
  if (policy.requireImagesForDamage && input.reason === 'damaged' && input.images.length === 0) {
    throw badRequest('Please attach a photo of the damaged item', { images: 'A photo is required' });
  }
  await assertOwnedUploads(user._id, input.images.map((i) => i.url));

  const items = input.items.map((sel) => {
    const item = order.items.find((i) => i._id.toString() === sel.itemId);
    if (!item) throw badRequest('One of the selected items is not part of this order');
    if (sel.quantity > item.quantity) throw badRequest(`You can select at most ${item.quantity} of ${item.name}`);
    return { itemId: item._id, name: item.name, packLabel: item.packLabel, quantity: sel.quantity };
  });

  const nextStatus = input.kind === 'return' ? 'return_requested' : 'replacement_requested';
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, customerId: user._id, status: 'delivered' },
    { $set: { status: nextStatus }, $push: { history: historyEntry('delivered', nextStatus, user, 'customer', input.details.slice(0, 300)) } },
    { returnDocument: 'after' },
  ).lean<IOrder>();
  if (!updated) throw new AppError('CONFLICT', 'This order already has an open request');

  const request = await ReturnRequest.create({
    orderId: order._id,
    orderNumber: order.orderNumber,
    customerId: user._id,
    kind: input.kind,
    reason: input.reason,
    details: input.details,
    items,
    images: input.images,
  });
  await notifyAdmins(
    {
      type: input.kind === 'return' ? 'return_requested' : 'replacement_requested',
      title: `${input.kind === 'return' ? 'Return' : 'Replacement'} requested Â· ${order.orderNumber}`,
      message: `${user.name} Â· ${items.length} item(s) Â· ${formatPaise(order.pricing.total)} order`,
      link: `/admin/orders/${order._id.toString()}`,
      dedupeKey: `return:${request._id.toString()}`,
    },
    'orders.read',
  );
  await announceStatusChange(updated, nextStatus, null);
  return getMyOrder(user._id, orderId);
}

export async function listMyReturns(userId: Types.ObjectId) {
  const rows = await ReturnRequest.find({ customerId: userId }).sort({ createdAt: -1 }).limit(50).lean<IReturnRequest[]>();
  return rows.map((r) => toReturnDTO(r));
}

