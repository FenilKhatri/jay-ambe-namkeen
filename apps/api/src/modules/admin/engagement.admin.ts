import { Router } from 'express';
import { Types } from 'mongoose';
import {
  broadcastSchema,
  internalNoteSchema,
  paginationQuerySchema,
  SOCKET_EVENTS,
  ticketListQuerySchema,
  ticketMessageSchema,
  ticketUpdateSchema,
} from '@jan/shared';
import { badRequest, forbidden, notFound } from '../../lib/errors';
import { idParam, parseBody, parseQuery } from '../../lib/http';
import { getAuth, hasPermission, requirePermission } from '../../middleware/auth';
import { SupportTicket, type ISupportTicket } from '../../models/engagement';
import { Role, User, type IUser } from '../../models/user';
import { recordAudit } from '../audit/audit.service';
import { createCampaign, listCampaigns } from '../notifications/campaign.service';
import { notifyUser } from '../notifications/notification.service';
import { realtime } from '../realtime/emitter';
import { addMessage, getTicketForAdmin, listTicketsForAdmin } from '../support/support.service';

export const engagementAdminRouter = Router();

/* ---------- Broadcasts ---------- */

engagementAdminRouter.get('/campaigns', requirePermission('notifications.broadcast'), async (req, res) => {
  const { page, limit } = parseQuery(req, paginationQuerySchema);
  res.json(await listCampaigns(page, limit));
});

engagementAdminRouter.post('/campaigns', requirePermission('notifications.broadcast'), async (req, res) => {
  const input = parseBody(req, broadcastSchema);
  res.status(202).json({ campaign: await createCampaign(getAuth(req), input, req) });
});

/* ---------- Support ---------- */

engagementAdminRouter.get('/support/tickets', requirePermission('support.read'), async (req, res) => {
  res.json(await listTicketsForAdmin(parseQuery(req, ticketListQuerySchema), getAuth(req).user._id));
});

engagementAdminRouter.get('/support/assignees', requirePermission('support.assign'), async (_req, res) => {
  const roles = await Role.find({ permissions: 'support.reply' }).select('_id').lean();
  const admins = await User.find({ kind: 'admin', status: 'active', roleId: { $in: roles.map((r) => r._id) } }).select('name').lean<IUser[]>();
  res.json({ items: admins.map((a) => ({ id: a._id.toString(), name: a.name })) });
});

engagementAdminRouter.get('/support/tickets/:id', requirePermission('support.read'), async (req, res) => {
  res.json({ ticket: await getTicketForAdmin(idParam(req)) });
});

engagementAdminRouter.post('/support/tickets/:id/messages', requirePermission('support.reply'), async (req, res) => {
  const auth = getAuth(req);
  const input = parseBody(req, ticketMessageSchema);
  const ticket = await SupportTicket.findById(idParam(req)).lean<ISupportTicket>();
  if (!ticket) throw notFound('Conversation');
  res.status(201).json({ message: await addMessage(auth.user, ticket, 'admin', input) });
});

engagementAdminRouter.patch('/support/tickets/:id', requirePermission('support.read'), async (req, res) => {
  const auth = getAuth(req);
  const id = idParam(req);
  const input = parseBody(req, ticketUpdateSchema);
  const ticket = await SupportTicket.findById(id).lean<ISupportTicket>();
  if (!ticket) throw notFound('Conversation');
  const set: Record<string, unknown> = {};
  if (input.status || input.priority) {
    if (!hasPermission(req, 'support.reply')) throw forbidden();
    if (input.status) {
      set.status = input.status;
      set.resolvedAt = input.status === 'resolved' ? new Date() : null;
    }
    if (input.priority) set.priority = input.priority;
  }
  if (input.assigneeId !== undefined) {
    if (!hasPermission(req, 'support.assign')) throw forbidden();
    if (input.assigneeId) {
      const assignee = await User.findOne({ _id: input.assigneeId, kind: 'admin', status: 'active' }).lean<IUser>();
      if (!assignee) throw badRequest('Choose a valid team member');
      set.assigneeId = assignee._id;
    } else set.assigneeId = null;
  }
  await SupportTicket.updateOne({ _id: id }, { $set: set });
  await recordAudit(auth, { action: 'support.ticket_updated', targetType: 'support_ticket', targetId: id, summary: `Updated ${ticket.ticketNumber}`, metadata: { ...input }, req });
  if (input.status && input.status !== ticket.status) {
    await notifyUser(ticket.customerId, 'customer', {
      type: 'support_reply',
      title: input.status === 'resolved' ? `${ticket.ticketNumber} resolved` : `${ticket.ticketNumber} reopened`,
      message: input.status === 'resolved' ? 'We have marked your request as resolved. Reply any time if you need more help.' : 'Your support request has been reopened.',
      link: `/account/support?ticket=${id}`,
      dedupeKey: `ticket_status:${id}:${input.status}:${Date.now()}`,
    });
    realtime.toUser(ticket.customerId.toString(), SOCKET_EVENTS.ticketUpdated, { ticketId: id });
  }
  realtime.toPermission('support.read', SOCKET_EVENTS.ticketUpdated, { ticketId: id });
  res.json({ ticket: await getTicketForAdmin(id) });
});

engagementAdminRouter.post('/support/tickets/:id/notes', requirePermission('support.reply'), async (req, res) => {
  const auth = getAuth(req);
  const { body } = parseBody(req, internalNoteSchema);
  const id = idParam(req);
  const result = await SupportTicket.updateOne(
    { _id: id },
    { $push: { internalNotes: { _id: new Types.ObjectId(), body, authorId: auth.user._id, authorName: auth.user.name, createdAt: new Date() } } },
  );
  if (result.matchedCount === 0) throw notFound('Conversation');
  res.status(201).json({ ticket: await getTicketForAdmin(id) });
});
