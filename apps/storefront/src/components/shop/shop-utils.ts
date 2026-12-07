import { formatPaise, type ProductCardDTO, type VariantDTO } from '@jan/shared';
import { packLabel, type BrowserCategory } from '@/components/product/product-browser-utils';

export type ShopCategory = BrowserCategory & { description?: string };
export type ShopView = 'photos' | 'list';

export const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-herb';

/** The shopper's pick, else the pack they filtered by, else the first pack in stock. */
export function selectedVariant(product: ProductCardDTO, pickedId?: string, packFilter?: string): VariantDTO | undefined {
  return (
    product.variants.find((v) => v.id === pickedId) ??
    (packFilter ? product.variants.find((v) => v.inStock && v.packLabel === packLabel(packFilter)) : undefined) ??
    product.variants.find((v) => v.inStock) ??
    product.variants[0]
  );
}

/** Unit price derived from the live pack data, so shoppers can compare sizes. */
export function per100g(variant: VariantDTO): string | null {
  const unit = String(variant.packSize.unit).toLowerCase();
  const grams = unit === 'g' ? variant.packSize.value : unit === 'kg' ? variant.packSize.value * 1000 : 0;
  return grams > 0 ? `${formatPaise(Math.round((variant.unitPrice * 100) / grams))} per 100 g` : null;
}

export function savingPercent(variant?: VariantDTO): number {
  return variant && variant.unitPrice < variant.price
    ? Math.round(((variant.price - variant.unitPrice) / variant.price) * 100)
    : 0;
}
