'use client';

import { useTranslations } from 'next-intl';
import { Star } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import type { ProductCardDTO } from '@jan/shared';
import { RadioGroup } from '@/components/ui/choice';
import { cn } from '@/lib/cn';
import { ProductCardBuy } from './product-card-buy';
import { ProductCardMedia } from './product-card-media';

function compactCount(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k` : String(n);
}

/**
 * Product tile: photograph, name, price and an "Add to Cart" that becomes a live cart counter
 * once the pack is in the cart. `full` (shop, category, wishlist, related products) also lets
 * the shopper pick a pack size; `simple` (homepage) adds the first available pack, as in the design.
 * "Buy Now" lives on the product page.
 */
export function ProductCard({
  product,
  priority = false,
  className,
  variant = 'full',
}: {
  product: ProductCardDTO;
  priority?: boolean;
  className?: string;
  variant?: 'full' | 'simple';
}) {
  const t = useTranslations('components.product.productCard');
  const firstInStock = product.variants.find((v) => v.inStock) ?? product.variants[0];
  const [variantId, setVariantId] = useState(firstInStock?.id ?? '');
  const selected = product.variants.find((v) => v.id === variantId) ?? firstInStock;
  const href = `/products/${product.slug}`;
  const saving =
    selected && selected.unitPrice < selected.price
      ? Math.round(((selected.price - selected.unitPrice) / selected.price) * 100)
      : 0;
  const label = selected ? `${product.name} · ${selected.packLabel}` : product.name;
  const showPackLabel = variant === 'simple' || product.variants.length === 1;
  // The homepage (`simple`) tile is editorial: square photo, serif name, no card chrome.
  const editorial = variant === 'simple';

  return (
    <article
      className={cn(
        editorial
          ? 'group relative flex flex-col'
          : 'group ring-line/80 relative flex flex-col overflow-hidden rounded-[16px] bg-[#fffaf3] shadow-[0_18px_40px_-28px_rgb(90_14_28/0.5)] ring-1 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_26px_48px_-28px_rgb(90_14_28/0.55)]',
        className,
      )}
    >
      <ProductCardMedia
        product={product}
        href={href}
        priority={priority}
        editorial={editorial}
        saving={saving}
      />

      <div
        className={cn('flex flex-1 flex-col', editorial ? 'pt-5' : 'px-3.5 pt-3.5 pb-4 sm:px-4')}
      >
        <h3
          className={
            editorial
              ? 'font-serif text-[1.2rem] leading-snug tracking-[-0.02em] text-[#35291F] sm:text-[1.3rem]'
              : 'text-ink font-sans text-[15px] leading-snug font-medium sm:text-[16px]'
          }
        >
          <Link href={href} className="hover:text-herb transition-colors">
            {product.name}
          </Link>
        </h3>

        {variant === 'full' && product.ratingCount > 0 && (
          <p className="text-ink-soft mt-1 flex items-center gap-1 text-[12px]">
            <Star className="fill-gold text-gold size-3.5" aria-hidden />
            <span className="font-semibold">{product.ratingAverage.toFixed(1)}</span>
            <span className="text-muted">
              {t('review', { compactCount: compactCount(product.ratingCount), value: product.ratingCount === 1 ? '' : 's' })}</span>
          </p>
        )}

        {variant === 'full' && product.variants.length > 1 && (
          <RadioGroup
            className="mt-2.5"
            name={`pack-${product.id}`}
            legend={t('packSizeFor', { name: product.name })}
            hideLegend
            variant="chip"
            value={selected?.id ?? null}
            onChange={setVariantId}
            options={product.variants.map((v) => ({
              value: v.id,
              label: v.packLabel,
              disabled: !v.inStock,
            }))}
          />
        )}

        <ProductCardBuy
          product={product}
          selected={selected}
          label={label}
          editorial={editorial}
          saving={saving}
          showPackLabel={showPackLabel}
        />
        {selected?.lowStock && selected.inStock && (
          <p className="text-terracotta mt-2 text-[12px] font-medium">
            {t('onlyLeft', { availableQuantity: selected.availableQuantity })}</p>
        )}
      </div>
    </article>
  );
}

export function ProductGrid({
  products,
  className,
  priorityCount = 0,
  columns = 4,
  variant = 'full',
}: {
  products: ProductCardDTO[];
  className?: string;
  priorityCount?: number;
  columns?: 3 | 4;
  variant?: 'full' | 'simple';
}) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-3.5 sm:gap-6',
        columns === 4 ? 'lg:grid-cols-4 xl:gap-8' : 'md:grid-cols-3',
        className,
      )}
    >
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < priorityCount} variant={variant} />
      ))}
    </div>
  );
}
