import type { Types } from 'mongoose';
import {
  SOCKET_EVENTS,
  SUPPORT_CATEGORY_LABELS,
  type CreateTicketInput,
  type PagedResult,
  type TicketDetailDTO,
  type TicketDTO,
  type TicketMessageInput,
  type TicketMessageDTO,
} from '@jan/shared';
import type { z } from 'zod';
import type { ticketListQuerySchema } from '@jan/shared';
import { escapeRegex } from '../../lib/crypto';
import { badRequest, notFound } from '../../lib/errors';
import { Product } from '../../models/catalog';
import { Counter, Order } from '../../models/commerce';
import { SupportTicket, TicketMessage, type ISupportTicket, type ITicketMessage } from '../../models/engagement';
import { User, type IUser } from '../../models/user';
import { notifyAdmins, notifyUser } from '../notifications/notification.service';
import { realtime } from '../realtime/emitter';
import { assertOwnedUploads } from '../uploads/upload.service';

type Viewer = 'customer' | 'admin';

interface TicketRefs {
  orders: Map<string, string>;
  products: Map<string, { name: string; slug: string }>;
  users: Map<string, { name: string; email: string }>;
}

async function loadRefs(tickets: ISupportTicket[], withUsers: boolean): Promise<TicketRefs> {
  const orderIds = tickets.flatMap((t) => (t.orderId ? [t.orderId] : []));
  const productIds = tickets.flatMap((t) => (t.productId ? [t.productId] : []));
  const userIds = withUsers ? tickets.flatMap((t) => [t.customerId, ...(t.assigneeId ? [t.assigneeId] : [])]) : [];
  const [orders, products, users] = await Promise.all([
    orderIds.length ? Order.find({ _id: { $in: orderIds } }).select('orderNumber').lean() : [],
    productIds.length ? Product.find({ _id: { $in: productIds } }).select('name slug').lean() : [],
    userIds.length ? User.find({ _id: { $in: userIds } }).select('name email').lean<IUser[]>() : [],
  ]);
  return {
    orders: new Map(orders.map((o) => [o._id.toString(), o.orderNumber])),
    products: new Map(products.map((p) => [p._id.toString(), { name: p.name, slug: p.slug }])),
    users: new Map(users.map((u) => [u._id.toString(), { name: u.name, email: u.email }])),
  };
}

function toTicketDTO(t: ISupportTicket, viewer: Viewer, refs: TicketRefs): TicketDTO {
  const orderNumber = t.orderId ? refs.orders.get(t.orderId.toString()) : undefined;
  const product = t.productId ? refs.products.get(t.productId.toString()) : undefined;
  const dto: TicketDTO = {
    id: t._id.toString(),
    ticketNumber: t.ticketNumber,
    category: t.category,
    subject: t.subject,
    status: t.status,
    priority: t.priority,
    order: t.orderId && orderNumber ? { id: t.orderId.toString(), orderNumber } : null,
    product: t.productId && product ? { id: t.productId.toString(), ...product } : null,
    unreadCount: viewer === 'customer' ? t.unreadForCustomer : t.unreadForAdmin,
    lastMessageAt: t.lastMessageAt.toISOString(),
    lastMessagePreview: t.lastMessagePreview,
    createdAt: t.createdAt.toISOString(),
  };
  if (viewer === 'admin') {
    const customer = refs.users.get(t.customerId.toString());
    dto.customer = { id: t.customerId.toString(), name: customer?.name ?? 'Customer', email: customer?.email ?? '' };
    const assignee = t.assigneeId ? refs.users.get(t.assigneeId.toString()) : undefined;
    dto.assignee = t.assigneeId && assignee ? { id: t.assigneeId.toString(), name: assignee.name } : null;
  }
  return dto;
}

function toMessageDTO(m: ITicketMessage, viewer: Viewer): TicketMessageDTO {
  return {
    id: m._id.toString(),
    body: m.body,
    attachments: m.attachments.map((a) => ({ url: a.url, alt: a.alt })),
    senderKind: m.senderKind,
    // Customers see the team name rather than individual staff names.
    senderName: m.senderKind === 'admin' && viewer === 'customer' ? 'Jay Ambe support' : m.senderName,
    createdAt: m.createdAt.toISOString(),
    readByOther: m.readAt != null,
  };
}

async function nextTicketNumber(): Promise<string> {
  const c = await Counter.findOneAndUpdate({ _id: 'ticket' }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' }).lean();
  return `SUP-${String(c?.seq ?? 1).padStart(5, '0')}`;
}

export async function createTicket(user: IUser, input: CreateTicketInput): Promise<TicketDetailDTO> {
  if (input.orderId) {
    const owned = await Order.exists({ _id: input.orderId, customerId: user._id });
    if (!owned) throw notFound('Order');
  }
  if (input.productId) {
    const exists = await Product.exists({ _id: input.productId });
    if (!exists) throw notFound('Product');
  }
  if (input.category === 'product_report' && !input.productId) throw badRequest('Choose the product you are reporting', { productId: 'Required' });
  await assertOwnedUploads(user._id, input.attachments.map((a) => a.url));

  const ticket = await SupportTicket.create({
    ticketNumber: await nextTicketNumber(),
    customerId: user._id,
    category: input.category,
    subject: input.subject,
    orderId: input.orderId ?? null,
    productId: input.productId ?? null,
    priority: input.category === 'delivery_complaint' || input.category === 'order_issue' ? 'high' : 'normal',
    lastMessagePreview: input.message.slice(0, 140),
    unreadForAdmin: 1,
  });
  await TicketMessage.create({ ticketId: ticket._id, senderId: user._id, senderKind: 'customer', senderName: user.name, body: input.message, attachments: input.attachments });

  const id = ticket._id.toString();
  const type = input.category === 'product_report' ? 'product_report' : 'support_request';
  await notifyAdmins(
    {
      type,
      title: `${SUPPORT_CATEGORY_LABELS[input.category]} · ${ticket.ticketNumber}`,
      message: `${user.name}: “${input.subject.slice(0, 120)}”`,
      link: `/admin/support/${id}`,
      dedupeKey: `ticket_created:${id}`,
    },
    'support.read',
  );
  realtime.toPermission('support.read', SOCKET_EVENTS.ticketUpdated, { ticketId: id });
  return getTicketForCustomer(user._id, id);
}

export async function listCustomerTickets(userId: Types.ObjectId): Promise<TicketDTO[]> {
  const rows = await SupportTicket.find({ customerId: userId }).sort({ lastMessageAt: -1 }).limit(100).lean<ISupportTicket[]>();
  const refs = await loadRefs(rows, false);
  return rows.map((t) => toTicketDTO(t, 'customer', refs));
}

async function detail(ticket: ISupportTicket, viewer: Viewer): Promise<TicketDetailDTO> {
  const [messages, refs] = await Promise.all([
    TicketMessage.find({ ticketId: ticket._id }).sort({ createdAt: 1 }).limit(500).lean<ITicketMessage[]>(),
    loadRefs([ticket], viewer === 'admin'),
  ]);
  const dto: TicketDetailDTO = { ...toTicketDTO(ticket, viewer, refs), messages: messages.map((m) => toMessageDTO(m, viewer)) };
  if (viewer === 'admin') {
    dto.internalNotes = ticket.internalNotes.map((n) => ({ id: n._id.toString(), body: n.body, authorName: n.authorName, createdAt: n.createdAt.toISOString() }));
  }
  return dto;
}

/** Reading a thread marks the other side's messages as read for this viewer. */
async function markRead(ticket: ISupportTicket, viewer: Viewer): Promise<void> {
  const otherKind = viewer === 'customer' ? 'admin' : 'customer';
  await TicketMessage.updateMany({ ticketId: ticket._id, senderKind: otherKind, readAt: null }, { $set: { readAt: new Date() } });
  await SupportTicket.updateOne({ _id: ticket._id }, { $set: viewer === 'customer' ? { unreadForCustomer: 0 } : { unreadForAdmin: 0 } });
}

export async function getTicketForCustomer(userId: Types.ObjectId, ticketId: string): Promise<TicketDetailDTO> {
  const ticket = await SupportTicket.findOne({ _id: ticketId, customerId: userId }).lean<ISupportTicket>();
  if (!ticket) throw notFound('Conversation');
  await markRead(ticket, 'customer');
  return detail({ ...ticket, unreadForCustomer: 0 }, 'customer');
}

export async function getTicketForAdmin(ticketId: string): Promise<TicketDetailDTO> {
  const ticket = await SupportTicket.findById(ticketId).lean<ISupportTicket>();
  if (!ticket) throw notFound('Conversation');
  await markRead(ticket, 'admin');
  return detail({ ...ticket, unreadForAdmin: 0 }, 'admin');
}

export async function addMessage(sender: IUser, ticket: ISupportTicket, viewer: Viewer, input: TicketMessageInput): Promise<TicketMessageDTO> {
  await assertOwnedUploads(sender._id, input.attachments.map((a) => a.url));
  const message = await TicketMessage.create({
    ticketId: ticket._id,
    senderId: sender._id,
    senderKind: viewer,
    senderName: sender.name,
    body: input.body,
    attachments: input.attachments,
  });
  const set: Record<string, unknown> = { lastMessageAt: new Date(), lastMessagePreview: input.body.slice(0, 140) };
  if (viewer === 'customer' && ticket.status === 'resolved') set.status = 'open';
  if (viewer === 'admin' && ticket.status === 'open') set.status = 'pending';
  await SupportTicket.updateOne({ _id: ticket._id }, { $set: set, $inc: viewer === 'customer' ? { unreadForAdmin: 1 } : { unreadForCustomer: 1 } });

  const id = ticket._id.toString();
  const plain = message.toObject<ITicketMessage>();
  realtime.toTicket(id, SOCKET_EVENTS.messageNew, { ticketId: id, message: toMessageDTO(plain, viewer === 'customer' ? 'admin' : 'customer') });
  if (viewer === 'admin') {
    realtime.toUser(ticket.customerId.toString(), SOCKET_EVENTS.ticketUpdated, { ticketId: id });
    await notifyUser(ticket.customerId, 'customer', {
      type: 'support_reply',
      title: `New reply on ${ticket.ticketNumber}`,
      message: input.body.slice(0, 160),
      link: `/account/support?ticket=${id}`,
      dedupeKey: `support_reply:${plain._id.toString()}`,
    });
  } else {
    realtime.toPermission('support.read', SOCKET_EVENTS.ticketUpdated, { ticketId: id });
    await notifyAdmins(
      {
        type: 'message',
        title: `Customer replied · ${ticket.ticketNumber}`,
        message: `${sender.name}: ${input.body.slice(0, 140)}`,
        link: `/admin/support/${id}`,
        dedupeKey: `support_message:${plain._id.toString()}`,
      },
      'support.read',
    );
  }
  return toMessageDTO(plain, viewer);
}

type AdminListQuery = z.output<typeof ticketListQuerySchema>;

export async function listTicketsForAdmin(q: AdminListQuery, adminId: Types.ObjectId): Promise<PagedResult<TicketDTO>> {
  const filter: Record<string, unknown> = {};
  if (q.status !== 'all') filter.status = q.status;
  if (q.priority !== 'all') filter.priority = q.priority;
  if (q.category !== 'all') filter.category = q.category;
  if (q.assigned === 'me') filter.assigneeId = adminId;
  if (q.assigned === 'unassigned') filter.assigneeId = null;
  if (q.q) {
    const rx = { $regex: escapeRegex(q.q), $options: 'i' };
    filter.$or = [{ ticketNumber: rx }, { subject: rx }, { lastMessagePreview: rx }];
  }
  const [rows, total] = await Promise.all([
    SupportTicket.find(filter).sort({ lastMessageAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean<ISupportTicket[]>(),
    SupportTicket.countDocuments(filter),
  ]);
  const refs = await loadRefs(rows, true);
  return { items: rows.map((t) => toTicketDTO(t, 'admin', refs)), page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) };
}

