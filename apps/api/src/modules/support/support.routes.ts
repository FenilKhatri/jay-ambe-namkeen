import { Router } from 'express';
import { createTicketSchema, ticketMessageSchema } from '@jan/shared';
import { notFound } from '../../lib/errors';
import { idParam, parseBody } from '../../lib/http';
import { getAuth, requireCustomer } from '../../middleware/auth';
import { writeLimiter } from '../../middleware/rate-limit';
import { noStore } from '../../middleware/security';
import { SupportTicket, type ISupportTicket } from '../../models/engagement';
import { addMessage, createTicket, getTicketForCustomer, listCustomerTickets } from './support.service';

export const supportRouter = Router();
supportRouter.use(noStore, requireCustomer);

supportRouter.get('/tickets', async (req, res) => {
  res.json({ items: await listCustomerTickets(getAuth(req).user._id) });
});

supportRouter.post('/tickets', writeLimiter, async (req, res) => {
  const input = parseBody(req, createTicketSchema);
  res.status(201).json({ ticket: await createTicket(getAuth(req).user, input) });
});

supportRouter.get('/tickets/:id', async (req, res) => {
  res.json({ ticket: await getTicketForCustomer(getAuth(req).user._id, idParam(req)) });
});

supportRouter.post('/tickets/:id/messages', writeLimiter, async (req, res) => {
  const auth = getAuth(req);
  const input = parseBody(req, ticketMessageSchema);
  const ticket = await SupportTicket.findOne({ _id: idParam(req), customerId: auth.user._id }).lean<ISupportTicket>();
  if (!ticket) throw notFound('Conversation');
  res.status(201).json({ message: await addMessage(auth.user, ticket, 'customer', input) });
});
