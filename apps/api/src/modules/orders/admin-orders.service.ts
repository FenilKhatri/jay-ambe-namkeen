import type { Request } from 'express';
import {
  canTransitionOrder,
  formatPaise,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  type ConfirmPaymentInput,
  type OrderDTO,
  type OrderStatus,
  type OrderSummaryDTO,
  type PagedResult,
  type ReturnStatus,
  SOCKET_EVENTS,
} from '@jan/shared';
import type { z } from 'zod';
import type { adminOrderListQuerySchema } from '@jan/shared';
import { escapeRegex } from '../../lib/crypto';
import { withTransaction } from '../../lib/db';
import { badRequest, conflict, notFound } from '../../lib/errors';
import { Product } from '../../models/catalog';
import { Order, type IOrder } from '../../models/commerce';
import { OrderFeedback, ReturnRequest, type IReturnRequest } from '../../models/engagement';
import { User, type IUser } from '../../models/user';
import type { AuthContext } from '../../types/express';
import { recordAudit } from '../audit/audit.service';
import { notifyAdmins, notifyUser } from '../notifications/notification.service';
import { realtime } from '../realtime/emitter';
import { getSettings } from '../settings/settings.service';
import { announceStatusChange, historyEntry, restoreStock } from './order-lifecycle';
import { toAdminOrderDTO, toOrderSummary, toReturnDTO } from './order.mapper';

type ListQuery = z.output<typeof adminOrderListQuerySchema>;

export async function adminListOrders(q: ListQuery): Promise<PagedResult<OrderSummaryDTO>> {
  const filter: Record<string, unknown> = {};
  if (q.status !== 'all') filter.status = q.status;
  if (q.payment !== 'all') filter['payment.status'] = q.payment;
  if (q.from || q.to) {
    const range: Record<string, Date> = {};
    if (q.from) range.$gte = new Date(`${q.from}T00:00:00.000Z`);
    if (q.to) range.$lte = new Date(`${q.to}T23:59:59.999Z`);
    filter.createdAt = range;
  }
  if (q.q) {
    const rx = { $regex: escapeRegex(q.q), $options: 'i' };
    filter.$or = [{ orderNumber: rx }, { 'address.fullName': rx }, { 'address.phone': rx }, { 'address.pincode': rx }];
  }
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean<IOrder[]>(),
    Order.countDocuments(filter),
  ]);
  return {
    items: orders.map((o) => toOrderSummary(o, { id: o.customerId.toString(), name: o.address.fullName, phone: o.address.phone })),
    page: q.page,
    limit: q.limit,
    total,
    totalPages: Math.ceil(total / q.limit),
  };
}

export async function adminGetOrder(orderId: string, canSeeCustomer: boolean): Promise<OrderDTO> {
  const order = await Order.findById(orderId).lean<IOrder>();
  if (!order) throw notFound('Order');
  const [feedback, returns, customer] = await Promise.all([
    OrderFeedback.find({ orderId: order._id }).lean(),
    ReturnRequest.find({ orderId: order._id }).sort({ createdAt: -1 }).lean<IReturnRequest[]>(),
    canSeeCustomer ? User.findById(order.customerId).select('name email phone').lean<IUser>() : null,
  ]);
  return toAdminOrderDTO(order, {
    feedback,
    returns,
    ...(customer ? { customer: { id: customer._id.toString(), name: customer.name, email: customer.email, phone: customer.phone } } : {}),
  });
}

/** Enforces the order state machine with optimistic concurrency on the current status. */
export async function adminTransitionOrder(actor: AuthContext, orderId: string, to: OrderStatus, remarks: string | null, req: Request): Promise<OrderDTO> {
  const order = await Order.findById(orderId).lean<IOrder>();
  if (!order) throw notFound('Order');
  if (to === 'returned' || to === 'replaced' || (['return_requested', 'replacement_requested'].includes(order.status) && to === 'delivered')) {
    throw badRequest('Use the return/replacement decision to resolve this request');
  }
  if (!canTransitionOrder(order.status, to)) {
    throw badRequest(`An order cannot move from “${ORDER_STATUS_LABELS[order.status]}” to “${ORDER_STATUS_LABELS[to]}”`);
  }
  const settings = to === 'delivered' ? await getSettings() : null;
  const set: Record<string, unknown> = { status: to };
  if (to === 'delivered' && settings) {
    const now = new Date();
    set.deliveredAt = now;
    set.returnEligibleUntil = new Date(now.getTime() + settings.policy.returnWindowHours * 3600_000);
  }
  if (to === 'cancelled') {
    set.cancelReason = remarks ?? 'Cancelled by the store';
    if (order.payment.status === 'pending') set['payment.status'] = 'void';
  }

  const updated = await withTransaction(async (session) => {
    const res = await Order.findOneAndUpdate(
      { _id: order._id, status: order.status },
      { $set: { ...set, ...(to === 'cancelled' ? { stockRestored: true } : {}) }, $push: { history: historyEntry(order.status, to, actor.user, 'admin', remarks) } },
      { returnDocument: 'after', session },
    ).lean<IOrder>();
    if (!res) throw conflict('This order was updated by someone else. Please refresh.');
    if (to === 'cancelled' && !order.stockRestored) await restoreStock(res, session);
    return res;
  });

  await recordAudit(actor, {
    action: 'order.status_changed',
    targetType: 'order',
    targetId: orderId,
    summary: `${order.orderNumber}: ${ORDER_STATUS_LABELS[order.status]} → ${ORDER_STATUS_LABELS[to]}`,
    metadata: { from: order.status, to, remarks },
    req,
  });
  await announceStatusChange(updated, to, remarks);
  return adminGetOrder(orderId, actor.permissions.has('customers.read'));
}

/**
 * Records payment collection. Delivery and payment are separate states: an order is never
 * marked paid automatically, only by an admin holding `payments.confirm`.
 */
export async function adminConfirmPayment(actor: AuthContext, orderId: string, input: ConfirmPaymentInput, req: Request): Promise<OrderDTO> {
  const order = await Order.findById(orderId).lean<IOrder>();
  if (!order) throw notFound('Order');
  if (!['out_for_delivery', 'delivered'].includes(order.status)) {
    throw badRequest('Payment can be confirmed once the order is out for delivery or delivered');
  }
  if (order.payment.status !== 'pending') throw conflict('Payment has already been recorded for this order');
  if (input.amountReceived !== order.pricing.total) {
    throw badRequest(`The amount received must equal the order total of ${formatPaise(order.pricing.total)}`, { amountReceived: 'Amount does not match the order total' });
  }
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, 'payment.status': 'pending' },
    {
      $set: {
        'payment.status': 'paid',
        'payment.method': input.method,
        'payment.amountReceived': input.amountReceived,
        'payment.reference': input.reference ?? null,
        'payment.remarks': input.remarks ?? null,
        'payment.confirmedAt': new Date(),
        'payment.confirmedBy': actor.user._id,
        'payment.confirmedByName': actor.user.name,
      },
    },
    { returnDocument: 'after' },
  ).lean<IOrder>();
  if (!updated) throw conflict('Payment has already been recorded for this order');

  await recordAudit(actor, {
    action: 'payment.confirmed',
    targetType: 'order',
    targetId: orderId,
    summary: `${order.orderNumber}: ${formatPaise(input.amountReceived)} collected via ${PAYMENT_METHOD_LABELS[input.method]}`,
    metadata: { method: input.method, amount: input.amountReceived, reference: input.reference ?? null },
    req,
  });
  const id = order._id.toString();
  await notifyUser(order.customerId, 'customer', {
    type: 'payment_received',
    title: `Payment received · ${order.orderNumber}`,
    message: `We received ${formatPaise(input.amountReceived)} via ${PAYMENT_METHOD_LABELS[input.method]}. Thank you!`,
    link: `/account/orders/${id}`,
    dedupeKey: `payment_received:${id}`,
  });
  await notifyAdmins(
    {
      type: 'payment_confirmed',
      title: `Payment collected · ${order.orderNumber}`,
      message: `${formatPaise(input.amountReceived)} via ${PAYMENT_METHOD_LABELS[input.method]}, confirmed by ${actor.user.name}.`,
      link: `/admin/orders/${id}`,
      dedupeKey: `payment_confirmed:${id}`,
    },
    'orders.read',
  );
  const payload = { orderId: id, status: updated.status, paymentStatus: updated.payment.status };
  realtime.toUser(order.customerId.toString(), SOCKET_EVENTS.orderUpdated, payload);
  realtime.toPermission('orders.read', SOCKET_EVENTS.orderUpdated, { ...payload, summary: toOrderSummary(updated) });
  realtime.toPermission('dashboard.view', SOCKET_EVENTS.dashboardRefresh, { reason: 'payment_confirmed' });
  return adminGetOrder(orderId, actor.permissions.has('customers.read'));
}

export async function adminDecideReturn(
  actor: AuthContext,
  returnId: string,
  status: Exclude<ReturnStatus, 'requested'>,
  note: string | null,
  restock: boolean,
  req: Request,
): Promise<OrderDTO> {
  const request = await ReturnRequest.findById(returnId).lean<IReturnRequest>();
  if (!request) throw notFound('Return request');
  const allowed: Record<ReturnStatus, ReturnStatus[]> = { requested: ['approved', 'rejected'], approved: ['completed', 'rejected'], rejected: [], completed: [] };
  if (!allowed[request.status].includes(status)) throw badRequest(`A ${request.status} request cannot be marked ${status}`);

  const order = await Order.findById(request.orderId).lean<IOrder>();
  if (!order) throw notFound('Order');
  const requestedStatus: OrderStatus = request.kind === 'return' ? 'return_requested' : 'replacement_requested';
  const finalStatus: OrderStatus | null = status === 'completed' ? (request.kind === 'return' ? 'returned' : 'replaced') : status === 'rejected' ? 'delivered' : null;

  await withTransaction(async (session) => {
    const res = await ReturnRequest.updateOne(
      { _id: request._id, status: request.status },
      { $set: { status, resolutionNote: note, decidedBy: actor.user._id, restocked: status === 'completed' && restock } },
      { session },
    );
    if (res.modifiedCount !== 1) throw conflict('This request was updated by someone else. Please refresh.');
    if (finalStatus) {
      const updated = await Order.updateOne(
        { _id: order._id, status: requestedStatus },
        { $set: { status: finalStatus }, $push: { history: historyEntry(requestedStatus, finalStatus, actor.user, 'admin', note) } },
        { session },
      );
      if (updated.modifiedCount !== 1) throw conflict('The order status changed. Please refresh.');
    }
    if (status === 'completed' && restock && request.kind === 'return') {
      for (const line of request.items) {
        const item = order.items.find((i) => i._id.equals(line.itemId));
        if (item) await Product.updateOne({ _id: item.productId, 'variants._id': item.variantId }, { $inc: { 'variants.$.stock': line.quantity } }, { session });
      }
    }
  });

  await recordAudit(actor, {
    action: `return.${status}`,
    targetType: 'return_request',
    targetId: returnId,
    summary: `${request.kind === 'return' ? 'Return' : 'Replacement'} for ${order.orderNumber} marked ${status}`,
    metadata: { note, restock },
    req,
  });
  const fresh = await Order.findById(order._id).lean<IOrder>();
  await notifyUser(order.customerId, 'customer', {
    type: request.kind === 'return' ? 'return_status' : 'replacement_status',
    title: `${request.kind === 'return' ? 'Return' : 'Replacement'} ${status} · ${order.orderNumber}`,
    message: note ?? `Your ${request.kind} request is now ${status}.`,
    link: `/account/orders/${order._id.toString()}`,
    dedupeKey: `return_status:${returnId}:${status}`,
  });
  if (fresh && finalStatus) await announceStatusChange(fresh, finalStatus, note);
  return adminGetOrder(order._id.toString(), actor.permissions.has('customers.read'));
}

export async function adminListReturns(status: ReturnStatus | 'all', page: number, limit: number) {
  const filter = status === 'all' ? {} : { status };
  const [rows, total] = await Promise.all([
    ReturnRequest.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean<IReturnRequest[]>(),
    ReturnRequest.countDocuments(filter),
  ]);
  const customers = await User.find({ _id: { $in: rows.map((r) => r.customerId) } }).select('name').lean();
  const names = new Map(customers.map((c) => [c._id.toString(), c.name]));
  return {
    items: rows.map((r) => toReturnDTO(r, { id: r.customerId.toString(), name: names.get(r.customerId.toString()) ?? 'Customer' })),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

