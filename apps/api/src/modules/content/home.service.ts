import type { Types } from 'mongoose';
import {
  HOMEPAGE_SECTION_KEYS,
  type BannerDTO,
  type HomeDTO,
  type HomeSectionDTO,
  type HomepageSectionConfigDTO,
  type HomepageSectionKey,
} from '@jan/shared';
import { Product } from '../../models/catalog';
import { Banner, HomepageSection, type IBanner, type IHomepageSection } from '../../models/content';
import { Review, type IReview } from '../../models/engagement';
import { toProductCard, type PopulatedProduct } from '../catalog/catalog.mapper';
import { activeCategoryIds, listCategoriesWithProducts } from '../catalog/catalog.service';
import { toReviewDTO } from '../reviews/review.mapper';

export const DEFAULT_SECTIONS: Record<HomepageSectionKey, Partial<IHomepageSection>> = {
  categories: { order: 1, eyebrow: 'Shop by category', title: 'Explore', accent: 'Our Categories', limit: 5 },
  featured: { order: 2, eyebrow: 'Featured products', title: 'Handpicked', accent: 'for You', limit: 4 },
  best_sellers: { order: 3, eyebrow: 'Best sellers', title: 'Loved by Our', accent: 'Customers', limit: 4 },
  all_products: { order: 4, isVisible: false, eyebrow: 'Our collection', title: 'From Our', accent: 'Kitchen', limit: 8 },
  why_choose_us: {
    order: 5,
    eyebrow: 'Why choose us',
    title: 'Why choose',
    accent: 'Jay Ambe',
    items: [
      { title: '100% Fresh Ingredients', description: 'Fried in small batches and packed the same day.', icon: 'leaf' },
      { title: 'Premium Quality', description: 'Clean oil, hand-ground masalas, no shortcuts.', icon: 'gem' },
      { title: 'Hygienic Packaging', description: 'Air-tight, food-grade packs that keep every wafer crisp.', icon: 'shield' },
      { title: 'Fast Delivery', description: 'Delivered by our own team around Himmatnagar.', icon: 'truck' },
      { title: 'Authentic Recipes', description: 'Family recipes and the taste you remember from home.', icon: 'handshake' },
    ],
  },
  how_it_works: {
    order: 6,
    eyebrow: 'How it works',
    title: 'A Simple 5-Step Process',
    accent: null,
    items: [
      { title: 'Browse', description: 'Explore our range', icon: 'search' },
      { title: 'Add to Cart', description: 'Pick your favourites', icon: 'cart' },
      { title: 'Place Order', description: 'Secure & easy checkout', icon: 'bag' },
      { title: 'Receive Delivery', description: 'At your doorstep', icon: 'truck' },
      { title: 'Enjoy', description: 'Taste the tradition', icon: 'smile' },
    ],
  },
  reviews: { order: 7, eyebrow: 'Customer reviews', title: 'What Our', accent: 'Customers Say', limit: 3 },
  cta: {
    order: 8,
    title: 'Bring home the taste of',
    accent: 'Gujarat',
    subtitle: 'Discover our premium range of namkeen & snacks.',
    ctaLabel: 'Shop Now',
    ctaHref: '/products',
  },
};

export async function ensureHomepageSections(): Promise<IHomepageSection[]> {
  const existing = await HomepageSection.find().lean<IHomepageSection[]>();
  const missing = HOMEPAGE_SECTION_KEYS.filter((k) => !existing.some((s) => s.key === k));
  if (missing.length) {
    await HomepageSection.bulkWrite(
      missing.map((key) => ({
        updateOne: { filter: { key }, update: { $setOnInsert: { key, isVisible: true, ...DEFAULT_SECTIONS[key] } }, upsert: true },
      })),
    );
    return HomepageSection.find().lean<IHomepageSection[]>();
  }
  return existing;
}

export function toSectionConfig(s: IHomepageSection): HomepageSectionConfigDTO {
  return {
    key: s.key,
    isVisible: s.isVisible,
    order: s.order,
    eyebrow: s.eyebrow ?? null,
    title: s.title ?? null,
    accent: s.accent ?? null,
    subtitle: s.subtitle ?? null,
    limit: s.limit,
    productIds: (s.productIds ?? []).map(String),
    reviewIds: (s.reviewIds ?? []).map(String),
    items: s.items ?? [],
    ctaLabel: s.ctaLabel ?? null,
    ctaHref: s.ctaHref ?? null,
    image: s.image ?? null,
  };
}

export function toBannerDTO(b: IBanner): BannerDTO {
  return {
    id: b._id.toString(),
    eyebrow: b.eyebrow,
    headline: b.headline,
    accent: b.accent,
    description: b.description,
    image: { url: b.image.url, alt: b.image.alt || b.headline },
    mobileImage: b.mobileImage ? { url: b.mobileImage.url, alt: b.mobileImage.alt || b.headline } : null,
    ctaLabel: b.ctaLabel,
    ctaHref: b.ctaHref,
    secondaryCtaLabel: b.secondaryCtaLabel,
    secondaryCtaHref: b.secondaryCtaHref,
    sortOrder: b.sortOrder,
    isActive: b.isActive,
  };
}

async function productsByIds(ids: Types.ObjectId[], categoryIds: Types.ObjectId[]) {
  const docs = await Product.find({ _id: { $in: ids }, status: 'active', categoryId: { $in: categoryIds } })
    .populate('categoryId', 'name slug')
    .lean<PopulatedProduct[]>();
  const order = new Map(ids.map((id, i) => [id.toString(), i]));
  return docs.sort((a, b) => (order.get(a._id.toString()) ?? 0) - (order.get(b._id.toString()) ?? 0));
}

async function productsWhere(filter: Record<string, unknown>, sort: Record<string, 1 | -1>, limit: number) {
  return Product.find({ status: 'active', ...filter }).sort(sort).limit(limit).populate('categoryId', 'name slug').lean<PopulatedProduct[]>();
}

async function resolveSection(config: HomepageSectionConfigDTO, raw: IHomepageSection, categoryIds: Types.ObjectId[]): Promise<HomeSectionDTO | null> {
  const inCats = { categoryId: { $in: categoryIds } };
  switch (config.key) {
    case 'categories': {
      const categories = (await listCategoriesWithProducts()).slice(0, config.limit);
      return categories.length ? { ...config, key: 'categories', categories } : null;
    }
    case 'featured': {
      const docs = await productsWhere({ ...inCats, isFeatured: true }, { sortOrder: 1, createdAt: -1 }, config.limit);
      return docs.length ? { ...config, key: 'featured', products: docs.map(toProductCard) } : null;
    }
    case 'best_sellers': {
      // Admin override list first; otherwise admin-flagged best sellers, then real sales volume.
      let docs = raw.productIds?.length ? await productsByIds(raw.productIds, categoryIds) : [];
      if (!docs.length) docs = await productsWhere({ ...inCats, isBestSeller: true }, { salesCount: -1, _id: -1 }, config.limit);
      if (!docs.length) docs = await productsWhere({ ...inCats, salesCount: { $gt: 0 } }, { salesCount: -1, _id: -1 }, config.limit);
      return docs.length ? { ...config, key: 'best_sellers', products: docs.slice(0, config.limit).map(toProductCard) } : null;
    }
    case 'all_products': {
      let docs = raw.productIds?.length ? await productsByIds(raw.productIds, categoryIds) : [];
      if (!docs.length) docs = await productsWhere({ ...inCats, showOnHomepage: true }, { homepageOrder: 1, createdAt: -1 }, config.limit);
      return docs.length ? { ...config, key: 'all_products', products: docs.slice(0, config.limit).map(toProductCard) } : null;
    }
    case 'reviews': {
      const filter = raw.reviewIds?.length ? { _id: { $in: raw.reviewIds }, status: 'approved' as const } : { showOnHomepage: true, status: 'approved' as const };
      const reviews = await Review.find(filter).sort({ createdAt: -1 }).limit(config.limit).populate('productId', 'name slug images').lean<IReview[]>();
      return reviews.length ? { ...config, key: 'reviews', reviews: reviews.map((r) => toReviewDTO(r, { withProduct: true })) } : null;
    }
    case 'why_choose_us':
    case 'how_it_works':
      return config.items.length ? { ...config, key: config.key } : null;
    case 'cta':
      return config.title ? { ...config, key: 'cta' } : null;
  }
}

export async function getHome(): Promise<HomeDTO> {
  const [banners, sections, categoryIds] = await Promise.all([
    Banner.find({ isActive: true }).sort({ sortOrder: 1, createdAt: -1 }).lean<IBanner[]>(),
    ensureHomepageSections(),
    activeCategoryIds(),
  ]);
  const visible = sections.filter((s) => s.isVisible).sort((a, b) => a.order - b.order);
  const resolved = await Promise.all(visible.map((s) => resolveSection(toSectionConfig(s), s, categoryIds)));
  return { banners: banners.map(toBannerDTO), sections: resolved.filter((s): s is HomeSectionDTO => s !== null) };
}
