import { effectiveUnitPrice, formatPackSize, MAX_CART_QUANTITY, type CategoryDTO, type ProductCardDTO, type ProductDetailDTO, type VariantDTO } from '@jan/shared';
import type { Types } from 'mongoose';
import type { ICategory, IProduct, IVariant } from '../../models/catalog';

export type PopulatedProduct = Omit<IProduct, 'categoryId'> & {
  categoryId: Pick<ICategory, '_id' | 'name' | 'slug'> | Types.ObjectId | null;
};

export function packKey(v: Pick<IVariant, 'packSize'>): string {
  return `${v.packSize.value}${v.packSize.unit}`;
}

export function toVariantDTO(v: IVariant): VariantDTO {
  const unitPrice = effectiveUnitPrice(v.price, v.salePrice);
  const available = v.isActive ? Math.max(0, v.stock) : 0;
  return {
    id: v._id.toString(),
    sku: v.sku,
    packSize: v.packSize,
    packLabel: formatPackSize(v.packSize.value, v.packSize.unit),
    price: v.price,
    salePrice: unitPrice < v.price ? unitPrice : null,
    unitPrice,
    inStock: available > 0,
    availableQuantity: Math.min(available, MAX_CART_QUANTITY),
    lowStock: available > 0 && available <= v.lowStockThreshold,
  };
}

function categoryRef(c: PopulatedProduct['categoryId']): ProductCardDTO['category'] {
  if (!c || !('name' in c)) return null;
  return { id: c._id.toString(), name: c.name, slug: c.slug };
}

export function toProductCard(p: PopulatedProduct): ProductCardDTO {
  const variants = p.variants.filter((v) => v.isActive).sort((a, b) => effectiveUnitPrice(a.price, a.salePrice) - effectiveUnitPrice(b.price, b.salePrice));
  return {
    id: p._id.toString(),
    name: p.name,
    slug: p.slug,
    shortDescription: p.shortDescription,
    images: p.images.map((i) => ({ url: i.url, alt: i.alt || p.name })),
    category: categoryRef(p.categoryId),
    variants: variants.map(toVariantDTO),
    ratingAverage: Math.round(p.ratingAverage * 10) / 10,
    ratingCount: p.ratingCount,
    inStock: p.inStock,
    isFeatured: p.isFeatured,
    isBestSeller: p.isBestSeller,
  };
}

export function toProductDetail(p: PopulatedProduct): ProductDetailDTO {
  return {
    ...toProductCard(p),
    description: p.description,
    ingredients: p.ingredients,
    highlights: p.highlights,
    storage: p.storage,
    shelfLife: p.shelfLife,
    tags: p.tags,
    seo: p.seo ?? {},
  };
}

export function toCategoryDTO(c: ICategory, productCount: number): CategoryDTO {
  return {
    id: c._id.toString(),
    name: c.name,
    slug: c.slug,
    description: c.description,
    image: c.image ? { url: c.image.url, alt: c.image.alt || c.name } : null,
    productCount,
    seo: c.seo ?? {},
  };
}

/** Denormalised listing fields, recomputed whenever a product or its variants change. */
export function computeProductAggregates(p: Pick<IProduct, 'name' | 'shortDescription' | 'tags' | 'variants'>) {
  const active = p.variants.filter((v) => v.isActive);
  const prices = active.map((v) => effectiveUnitPrice(v.price, v.salePrice));
  return {
    searchText: [p.name, p.shortDescription, ...p.tags].join(' ').toLowerCase(),
    minPrice: prices.length ? Math.min(...prices) : 0,
    maxPrice: prices.length ? Math.max(...prices) : 0,
    inStock: active.some((v) => v.stock > 0),
    packKeys: [...new Set(active.map(packKey))],
  };
}
