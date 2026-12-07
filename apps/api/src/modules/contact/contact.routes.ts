import { Router } from 'express';
import { z } from 'zod';
import { CONTACT_TOPIC_LABELS, contactMessageSchema, paginationQuerySchema } from '@jan/shared';
import { clientIp, parseBody, parseQuery } from '../../lib/http';
import { requireAdmin, requirePermission } from '../../middleware/auth';
import { contactLimiter } from '../../middleware/rate-limit';
import { noStore } from '../../middleware/security';
import { ContactMessage } from '../../models/content';
import { notifyAdmins } from '../notifications/notification.service';

export const contactRouter = Router();

/** Public contact form: stored, then every support admin is notified. */
contactRouter.post('/contact', contactLimiter, async (req, res) => {
  const input = parseBody(req, contactMessageSchema);
  const doc = await ContactMessage.create({ ...input, phone: input.phone || null, ip: clientIp(req) });
  await notifyAdmins(
    {
      type: 'support_request',
      title: `New enquiry · ${CONTACT_TOPIC_LABELS[input.topic]}`,
      message: `${input.name} (${input.email}): ${input.message.slice(0, 140)}`,
      link: '/admin/support?tab=enquiries',
      dedupeKey: `contact:${doc._id.toString()}`,
    },
    'support.read',
  );
  res.status(201).json({ ok: true });
});

contactRouter.get('/admin/contact-messages', noStore, requireAdmin, requirePermission('support.read'), async (req, res) => {
  const { page, limit } = parseQuery(req, paginationQuerySchema);
  const { status } = parseQuery(req, z.object({ status: z.enum(['new', 'read', 'archived', 'all']).default('all') }));
  const filter = status === 'all' ? {} : { status };
  const [items, total] = await Promise.all([
    ContactMessage.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    ContactMessage.countDocuments(filter),
  ]);
  res.json({
    items: items.map((m) => ({ id: m._id.toString(), name: m.name, email: m.email, phone: m.phone, topic: m.topic, message: m.message, status: m.status, createdAt: m.createdAt.toISOString() })),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});
