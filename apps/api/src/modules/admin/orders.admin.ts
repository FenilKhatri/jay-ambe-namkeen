import { Router } from 'express';
import { z } from 'zod';
import {
  adminOrderListQuerySchema,
  confirmPaymentSchema,
  FEEDBACK_KINDS,
  orderStatusUpdateSchema,
  paginationQuerySchema,
  returnDecisionSchema,
  RETURN_STATUSES,
  REVIEW_STATUSES,
  reviewModerationSchema,
} from '@jan/shared';
import { escapeRegex } from '../../lib/crypto';
import { idParam, parseBody, parseQuery } from '../../lib/http';
import { getAuth, hasPermission, requirePermission } from '../../middleware/auth';
import { Order } from '../../models/commerce';
import { OrderFeedback, Review, type IReview } from '../../models/engagement';
import { User } from '../../models/user';
import { recordAudit } from '../audit/audit.service';
import { adminConfirmPayment, adminDecideReturn, adminGetOrder, adminListOrders, adminListReturns, adminTransitionOrder } from '../orders/admin-orders.service';
import { toReviewDTO } from '../reviews/review.mapper';
import { moderateReview } from '../reviews/review.service';

export const ordersAdminRouter = Router();

ordersAdminRouter.get('/orders', requirePermission('orders.read'), async (req, res) => {
  res.json(await adminListOrders(parseQuery(req, adminOrderListQuerySchema)));
});

ordersAdminRouter.get('/orders/:id', requirePermission('orders.read'), async (req, res) => {
  res.json({ order: await adminGetOrder(idParam(req), hasPermission(req, 'customers.read')) });
});

ordersAdminRouter.post('/orders/:id/status', requirePermission('orders.update_status'), async (req, res) => {
  const { status, remarks } = parseBody(req, orderStatusUpdateSchema);
  res.json({ order: await adminTransitionOrder(getAuth(req), idParam(req), status, remarks ?? null, req) });
});

ordersAdminRouter.post('/orders/:id/payment', requirePermission('payments.confirm'), async (req, res) => {
  const input = parseBody(req, confirmPaymentSchema);
  res.json({ order: await adminConfirmPayment(getAuth(req), idParam(req), input, req) });
});

ordersAdminRouter.get('/returns', requirePermission('orders.read'), async (req, res) => {
  const { page, limit } = parseQuery(req, paginationQuerySchema);
  const { status } = parseQuery(req, z.object({ status: z.enum([...RETURN_STATUSES, 'all']).default('all') }));
  res.json(await adminListReturns(status, page, limit));
});

ordersAdminRouter.post('/returns/:id/decision', requirePermission('orders.update_status'), async (req, res) => {
  const input = parseBody(req, returnDecisionSchema);
  res.json({ order: await adminDecideReturn(getAuth(req), idParam(req), input.status, input.resolutionNote ?? null, input.restock, req) });
});

/* ---------- Reviews & feedback ---------- */

ordersAdminRouter.get('/reviews', requirePermission('reviews.moderate'), async (req, res) => {
  const { page, limit } = parseQuery(req, paginationQuerySchema);
  const q = parseQuery(
    req,
    z.object({
      status: z.enum([...REVIEW_STATUSES, 'all']).default('all'),
      rating: z.coerce.number().int().min(1).max(5).optional(),
      q: z.string().trim().max(80).optional(),
      productId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
    }),
  );
  const filter: Record<string, unknown> = {};
  if (q.status !== 'all') filter.status = q.status;
  if (q.rating) filter.rating = q.rating;
  if (q.productId) filter.productId = q.productId;
  if (q.q) {
    const rx = { $regex: escapeRegex(q.q), $options: 'i' };
    filter.$or = [{ body: rx }, { title: rx }, { authorName: rx }];
  }
  const [items, total] = await Promise.all([
    Review.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('productId', 'name slug images').lean<IReview[]>(),
    Review.countDocuments(filter),
  ]);
  res.json({ items: items.map((r) => toReviewDTO(r, { withProduct: true, admin: true })), page, limit, total, totalPages: Math.ceil(total / limit) });
});

ordersAdminRouter.patch('/reviews/:id', requirePermission('reviews.moderate'), async (req, res) => {
  const auth = getAuth(req);
  const id = idParam(req);
  const input = parseBody(req, reviewModerationSchema);
  const review = await moderateReview(id, input.status, input.showOnHomepage, auth.user._id);
  await recordAudit(auth, { action: 'review.moderated', targetType: 'review', targetId: id, summary: `Review marked ${input.status}`, metadata: { showOnHomepage: review.showOnHomepage }, req });
  res.json({ review: toReviewDTO(review, { admin: true }) });
});

ordersAdminRouter.get('/feedback', requirePermission('orders.read'), async (req, res) => {
  const { page, limit } = parseQuery(req, paginationQuerySchema);
  const { kind } = parseQuery(req, z.object({ kind: z.enum([...FEEDBACK_KINDS, 'all']).default('all') }));
  const filter = kind === 'all' ? {} : { kind };
  const [rows, total, summary] = await Promise.all([
    OrderFeedback.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    OrderFeedback.countDocuments(filter),
    OrderFeedback.aggregate<{ _id: string; avg: number; count: number }>([{ $group: { _id: '$kind', avg: { $avg: '$rating' }, count: { $sum: 1 } } }]),
  ]);
  const [orders, users] = await Promise.all([
    Order.find({ _id: { $in: rows.map((r) => r.orderId) } }).select('orderNumber').lean(),
    User.find({ _id: { $in: rows.map((r) => r.userId) } }).select('name').lean(),
  ]);
  const orderNo = new Map(orders.map((o) => [o._id.toString(), o.orderNumber]));
  const names = new Map(users.map((u) => [u._id.toString(), u.name]));
  res.json({
    items: rows.map((r) => ({
      id: r._id.toString(),
      kind: r.kind,
      rating: r.rating,
      comment: r.comment,
      orderId: r.orderId.toString(),
      orderNumber: orderNo.get(r.orderId.toString()) ?? '',
      customerName: names.get(r.userId.toString()) ?? 'Customer',
      createdAt: r.createdAt.toISOString(),
    })),
    summary: Object.fromEntries(summary.map((s) => [s._id, { average: Math.round(s.avg * 10) / 10, count: s.count }])),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});
