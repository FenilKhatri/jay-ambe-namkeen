import type { ReviewDTO } from '@jan/shared';
import type { Types } from 'mongoose';
import type { IImage } from '../../models/catalog';
import type { IReview } from '../../models/engagement';

type PopulatedReviewProduct = { _id: Types.ObjectId; name: string; slug: string; images?: IImage[] };

function isPopulated(v: unknown): v is PopulatedReviewProduct {
  return typeof v === 'object' && v !== null && 'name' in v && 'slug' in v;
}

/** Public reviews show only the author's first name and last initial. */
export function publicAuthorName(name: string): string {
  const [first, ...rest] = name.trim().split(/\s+/);
  const last = rest.at(-1);
  return last ? `${first} ${last[0]?.toUpperCase()}.` : (first ?? 'Customer');
}

export function toReviewDTO(r: IReview, opts: { withProduct?: boolean; admin?: boolean } = {}): ReviewDTO {
  const product = r.productId as unknown;
  const dto: ReviewDTO = {
    id: r._id.toString(),
    rating: r.rating,
    title: r.title,
    body: r.body,
    authorName: opts.admin ? r.authorName : publicAuthorName(r.authorName),
    verifiedPurchase: r.verifiedPurchase,
    createdAt: r.createdAt.toISOString(),
  };
  if (opts.withProduct && isPopulated(product)) {
    const img = product.images?.[0];
    dto.product = { id: product._id.toString(), name: product.name, slug: product.slug, image: img ? { url: img.url, alt: img.alt || product.name } : null };
  }
  if (opts.admin) {
    dto.status = r.status;
    dto.showOnHomepage = r.showOnHomepage;
  }
  return dto;
}
