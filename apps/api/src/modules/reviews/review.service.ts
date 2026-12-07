import { Types } from 'mongoose';
import type { OrderStatus, PagedResult, ReviewDTO, ReviewInput, ReviewSummaryDTO } from '@jan/shared';
import { AppError, badRequest, notFound } from '../../lib/errors';
import { CACHE_TAGS, revalidateStorefront } from '../../lib/revalidate';
import { Product } from '../../models/catalog';
import { Order } from '../../models/commerce';
import { Review, type IReview } from '../../models/engagement';
import type { IUser } from '../../models/user';
import { notifyAdmins, notifyUser } from '../notifications/notification.service';
import { toReviewDTO } from './review.mapper';

const REVIEWABLE_STATUSES: OrderStatus[] = ['delivered', 'return_requested', 'replacement_requested', 'replaced'];

export async function listProductReviews(productId: string, page: number, limit: number): Promise<PagedResult<ReviewDTO>> {
  const filter = { productId: new Types.ObjectId(productId), status: 'approved' as const };
  const [items, total] = await Promise.all([
    Review.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean<IReview[]>(),
    Review.countDocuments(filter),
  ]);
  return { items: items.map((r) => toReviewDTO(r)), page, limit, total, totalPages: Math.ceil(total / limit) };
}

export async function getReviewSummary(productId: string): Promise<ReviewSummaryDTO> {
  const rows = await Review.aggregate<{ _id: 1 | 2 | 3 | 4 | 5; count: number }>([
    { $match: { productId: new Types.ObjectId(productId), status: 'approved' } },
    { $group: { _id: '$rating', count: { $sum: 1 } } },
  ]);
  const distribution: ReviewSummaryDTO['distribution'] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let count = 0;
  let sum = 0;
  for (const r of rows) {
    distribution[r._id] = r.count;
    count += r.count;
    sum += r._id * r.count;
  }
  return { average: count ? Math.round((sum / count) * 10) / 10 : 0, count, distribution };
}

export async function recomputeProductRating(productId: Types.ObjectId): Promise<void> {
  const [row] = await Review.aggregate<{ avg: number; count: number }>([
    { $match: { productId, status: 'approved' } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const product = await Product.findByIdAndUpdate(productId, { $set: { ratingAverage: row?.avg ?? 0, ratingCount: row?.count ?? 0 } }, { returnDocument: 'after' })
    .select('slug')
    .lean();
  if (product) revalidateStorefront([CACHE_TAGS.catalog, CACHE_TAGS.product(product.slug), CACHE_TAGS.home]);
}

/** A verified-purchase review requires a delivered order, owned by the caller, containing the product. */
export async function createReview(user: IUser, productId: string, input: ReviewInput): Promise<ReviewDTO> {
  const order = await Order.findOne({
    _id: input.orderId,
    customerId: user._id,
    status: { $in: REVIEWABLE_STATUSES },
    'items.productId': new Types.ObjectId(productId),
  })
    .select('_id orderNumber')
    .lean();
  if (!order) throw new AppError('FORBIDDEN', 'You can review products from your delivered orders only');

  const product = await Product.findById(productId).select('name slug').lean();
  if (!product) throw notFound('Product');

  const exists = await Review.exists({ productId: product._id, userId: user._id });
  if (exists) throw badRequest('You have already reviewed this product');

  const review = await Review.create({
    productId: product._id,
    userId: user._id,
    orderId: order._id,
    authorName: user.name,
    rating: input.rating,
    title: input.title ?? null,
    body: input.body,
    status: 'pending',
    verifiedPurchase: true,
  });
  await notifyAdmins(
    {
      type: 'product_review',
      title: `New ${input.rating}★ review`,
      message: `${user.name} reviewed ${product.name}.`,
      link: `/admin/reviews?highlight=${review._id.toString()}`,
      dedupeKey: `product_review:${review._id.toString()}`,
    },
    'reviews.moderate',
  );
  return toReviewDTO(review.toObject<IReview>());
}

export async function moderateReview(reviewId: string, status: IReview['status'], showOnHomepage: boolean | undefined, moderatorId: Types.ObjectId): Promise<IReview> {
  const set: Record<string, unknown> = { status, moderatedBy: moderatorId };
  if (showOnHomepage !== undefined) set.showOnHomepage = status === 'approved' ? showOnHomepage : false;
  if (status !== 'approved') set.showOnHomepage = false;
  const review = await Review.findByIdAndUpdate(reviewId, { $set: set }, { returnDocument: 'after' }).lean<IReview>();
  if (!review) throw notFound('Review');
  await recomputeProductRating(review.productId);
  revalidateStorefront([CACHE_TAGS.home]);
  if (status !== 'pending') {
    const product = await Product.findById(review.productId).select('name slug').lean();
    await notifyUser(review.userId, 'customer', {
      type: 'review_update',
      title: status === 'approved' ? 'Your review is live' : 'Your review was not published',
      message: status === 'approved' ? `Thanks! Your review of ${product?.name ?? 'the product'} is now visible.` : `Your review of ${product?.name ?? 'the product'} did not meet our review guidelines.`,
      link: product ? `/products/${product.slug}` : null,
      dedupeKey: `review_update:${review._id.toString()}:${status}`,
    });
  }
  return review;
}
