import { Router } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import {
  cancelOrderSchema,
  checkoutSchema,
  feedbackInputSchema,
  objectIdSchema,
  paginationQuerySchema,
  returnRequestSchema,
  reviewInputSchema,
  updateOrderInstructionsSchema,
} from '@jan/shared';
import { idParam, parseBody, parseQuery } from '../../lib/http';
import { getAuth, requireCustomer } from '../../middleware/auth';
import { checkoutLimiter, writeLimiter } from '../../middleware/rate-limit';
import { noStore } from '../../middleware/security';
import { Order } from '../../models/commerce';
import { Review } from '../../models/engagement';
import { createReview } from '../reviews/review.service';
import { placeOrder } from './checkout.service';
import {
  cancelMyOrder,
  getMyOrder,
  listMyOrders,
  listMyReturns,
  reorder,
  requestReturn,
  submitFeedback,
  updateMyInstructions,
} from './customer-orders.service';

export const customerOrdersRouter = Router();
customerOrdersRouter.use(noStore, requireCustomer);

customerOrdersRouter.post('/checkout', checkoutLimiter, async (req, res) => {
  const input = parseBody(req, checkoutSchema);
  const { order, created } = await placeOrder(getAuth(req).user, input);
  res.status(created ? 201 : 200).json({ order });
});

customerOrdersRouter.get('/orders', async (req, res) => {
  const { page, limit } = parseQuery(req, paginationQuerySchema);
  res.json(await listMyOrders(getAuth(req).user._id, page, Math.min(limit, 50)));
});

customerOrdersRouter.get('/orders/:id', async (req, res) => {
  res.json({ order: await getMyOrder(getAuth(req).user._id, idParam(req)) });
});

customerOrdersRouter.post('/orders/:id/cancel', writeLimiter, async (req, res) => {
  const { reason } = parseBody(req, cancelOrderSchema);
  res.json({ order: await cancelMyOrder(getAuth(req).user, idParam(req), reason) });
});

customerOrdersRouter.put('/orders/:id/instructions', writeLimiter, async (req, res) => {
  const { instructions } = parseBody(req, updateOrderInstructionsSchema);
  res.json({ order: await updateMyInstructions(getAuth(req).user, idParam(req), instructions) });
});

customerOrdersRouter.post('/orders/:id/reorder', writeLimiter, async (req, res) => {
  const { itemId } = parseBody(req, z.strictObject({ itemId: objectIdSchema.optional() }));
  res.json(await reorder(getAuth(req).user, idParam(req), itemId));
});

customerOrdersRouter.post('/orders/:id/feedback', writeLimiter, async (req, res) => {
  const input = parseBody(req, feedbackInputSchema);
  res.status(201).json({ order: await submitFeedback(getAuth(req).user, idParam(req), input) });
});

customerOrdersRouter.post('/orders/:id/returns', writeLimiter, async (req, res) => {
  const input = parseBody(req, returnRequestSchema);
  res.status(201).json({ order: await requestReturn(getAuth(req).user, idParam(req), input) });
});

customerOrdersRouter.get('/returns', async (req, res) => {
  res.json({ items: await listMyReturns(getAuth(req).user._id) });
});

/** Whether the caller may review this product (delivered order containing it, not yet reviewed). */
customerOrdersRouter.get('/products/:productId/review-eligibility', async (req, res) => {
  const user = getAuth(req).user;
  const productId = new Types.ObjectId(idParam(req, 'productId'));
  const [order, existing] = await Promise.all([
    Order.findOne({ customerId: user._id, 'items.productId': productId, status: { $in: ['delivered', 'return_requested', 'replacement_requested', 'replaced'] } })
      .sort({ createdAt: -1 })
      .select('_id orderNumber')
      .lean(),
    Review.exists({ userId: user._id, productId }),
  ]);
  res.json({ eligible: Boolean(order) && !existing, alreadyReviewed: Boolean(existing), orderId: order?._id.toString() ?? null, orderNumber: order?.orderNumber ?? null });
});

customerOrdersRouter.post('/products/:productId/reviews', writeLimiter, async (req, res) => {
  const input = parseBody(req, reviewInputSchema);
  res.status(201).json({ review: await createReview(getAuth(req).user, idParam(req, 'productId'), input) });
});
