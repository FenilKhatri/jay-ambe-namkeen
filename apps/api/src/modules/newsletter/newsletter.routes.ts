import { Router } from 'express';
import { z } from 'zod';
import { emailSchema, paginationQuerySchema } from '@jan/shared';
import { parseBody, parseQuery } from '../../lib/http';
import { requireAdmin, requirePermission } from '../../middleware/auth';
import { authLimiter } from '../../middleware/rate-limit';
import { noStore } from '../../middleware/security';
import { NewsletterSubscriber } from '../../models/content';

export const newsletterRouter = Router();

/** Idempotent subscribe; the response is identical for new and existing emails (no enumeration). */
newsletterRouter.post('/newsletter', authLimiter, async (req, res) => {
  const { email } = parseBody(req, z.strictObject({ email: emailSchema }));
  await NewsletterSubscriber.updateOne({ email }, { $setOnInsert: { email, source: 'footer' } }, { upsert: true });
  res.status(201).json({ ok: true });
});

newsletterRouter.get('/admin/newsletter', noStore, requireAdmin, requirePermission('content.manage'), async (req, res) => {
  const { page, limit } = parseQuery(req, paginationQuerySchema);
  const [items, total] = await Promise.all([
    NewsletterSubscriber.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    NewsletterSubscriber.countDocuments(),
  ]);
  res.json({ items: items.map((s) => ({ id: s._id.toString(), email: s.email, createdAt: s.createdAt.toISOString() })), page, limit, total, totalPages: Math.ceil(total / limit) });
});
