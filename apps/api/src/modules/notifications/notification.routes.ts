import { Router, type NextFunction, type Request, type Response } from 'express';
import { Types } from 'mongoose';
import { notificationBulkSchema, notificationListQuerySchema, notificationPatchSchema } from '@jan/shared';
import { escapeRegex } from '../../lib/crypto';
import { notFound } from '../../lib/errors';
import { decodeCursor, encodeCursor, idParam, parseBody, parseQuery } from '../../lib/http';
import { getAuth, requireAdmin, requireAuth } from '../../middleware/auth';
import { writeLimiter } from '../../middleware/rate-limit';
import { noStore } from '../../middleware/security';
import { Notification, type INotification } from '../../models/engagement';
import { getCounts, pushCounts, toNotificationDTO } from './notification.service';

export const notificationRouter = Router();

/** Admins additionally need a fully MFA-verified admin session. */
function requirePrincipal(req: Request, res: Response, next: NextFunction): void {
  requireAuth(req, res, (err?: unknown) => {
    if (err) return next(err);
    if (req.auth?.user.kind === 'admin') return requireAdmin(req, res, next);
    next();
  });
}

notificationRouter.use(noStore, requirePrincipal);

interface Cursor {
  t: string;
  id: string;
}
const isCursor = (v: unknown): v is Cursor =>
  typeof v === 'object' && v !== null && 't' in v && 'id' in v && typeof v.t === 'string' && typeof v.id === 'string' && Types.ObjectId.isValid(v.id);

notificationRouter.get('/', async (req, res) => {
  const q = parseQuery(req, notificationListQuerySchema);
  const recipientId = getAuth(req).user._id;
  const filter: Record<string, unknown> = { recipientId, deletedAt: null };
  if (q.filter === 'unread') filter.readAt = null;
  if (q.filter === 'read') filter.readAt = { $ne: null };
  if (q.filter === 'starred') filter.starred = true;
  if (q.type) filter.type = q.type;
  if (q.q) {
    const rx = { $regex: escapeRegex(q.q), $options: 'i' };
    filter.$and = [{ $or: [{ title: rx }, { message: rx }] }];
  }
  const cursor = decodeCursor(q.cursor, isCursor);
  if (cursor) {
    const t = new Date(cursor.t);
    filter.$or = [{ createdAt: { $lt: t } }, { createdAt: t, _id: { $lt: new Types.ObjectId(cursor.id) } }];
  }
  const docs = await Notification.find(filter).sort({ createdAt: -1, _id: -1 }).limit(q.limit + 1).lean<INotification[]>();
  const hasMore = docs.length > q.limit;
  const page = hasMore ? docs.slice(0, q.limit) : docs;
  const last = page.at(-1);
  res.json({
    items: page.map(toNotificationDTO),
    nextCursor: hasMore && last ? encodeCursor({ t: last.createdAt.toISOString(), id: last._id.toString() }) : null,
    counts: await getCounts(recipientId),
  });
});

notificationRouter.get('/counts', async (req, res) => {
  res.json(await getCounts(getAuth(req).user._id));
});

notificationRouter.patch('/:id', writeLimiter, async (req, res) => {
  const id = idParam(req);
  const input = parseBody(req, notificationPatchSchema);
  const recipientId = getAuth(req).user._id;
  const set: Record<string, unknown> = {};
  if (input.read !== undefined) set.readAt = input.read ? new Date() : null;
  if (input.starred !== undefined) set.starred = input.starred;
  const doc = await Notification.findOneAndUpdate({ _id: id, recipientId, deletedAt: null }, { $set: set }, { returnDocument: 'after' }).lean<INotification>();
  if (!doc) throw notFound('Notification');
  await pushCounts(recipientId.toString());
  res.json({ notification: toNotificationDTO(doc) });
});

notificationRouter.post('/read-all', writeLimiter, async (req, res) => {
  const recipientId = getAuth(req).user._id;
  await Notification.updateMany({ recipientId, deletedAt: null, readAt: null }, { $set: { readAt: new Date() } });
  await pushCounts(recipientId.toString());
  res.json({ counts: await getCounts(recipientId) });
});

notificationRouter.post('/bulk', writeLimiter, async (req, res) => {
  const { ids, action } = parseBody(req, notificationBulkSchema);
  const recipientId = getAuth(req).user._id;
  // Ownership is part of the filter: ids belonging to other users are silently ignored.
  const filter = { _id: { $in: ids.map((i) => new Types.ObjectId(i)) }, recipientId, deletedAt: null };
  const updates = {
    read: { readAt: new Date() },
    unread: { readAt: null },
    star: { starred: true },
    unstar: { starred: false },
    delete: { deletedAt: new Date() },
  } as const;
  const result = await Notification.updateMany(filter, { $set: updates[action] });
  await pushCounts(recipientId.toString());
  res.json({ affected: result.modifiedCount, counts: await getCounts(recipientId) });
});

notificationRouter.delete('/:id', writeLimiter, async (req, res) => {
  const recipientId = getAuth(req).user._id;
  const result = await Notification.updateOne({ _id: idParam(req), recipientId, deletedAt: null }, { $set: { deletedAt: new Date() } });
  if (result.matchedCount === 0) throw notFound('Notification');
  await pushCounts(recipientId.toString());
  res.json({ ok: true });
});
