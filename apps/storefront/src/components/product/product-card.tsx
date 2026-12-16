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

/**
 * Product tile: photograph, name, pack and price, and "Add", which becomes a live cart counter
 * once the pack is in the cart. With several pack sizes the shopper picks one on the tile.
 * `variant` is kept for older call sites; every tile now shares one design.
 */
export function ProductCard({
  product,
  priority = false,
  className,
  selectedId,
  onPick,
}: {
  product: ProductCardDTO;
  priority?: boolean;
  className?: string;
  variant?: 'full' | 'simple';
  /** Controlled pack choice (the shop page remembers picks across view changes). */
  selectedId?: string;
  onPick?: (variantId: string) => void;
}) {
  const t = useTranslations('components.product.productCard');
  const firstInStock = product.variants.find((v) => v.inStock) ?? product.variants[0];
  const [ownPick, setOwnPick] = useState(firstInStock?.id ?? '');
  const variantId = selectedId ?? ownPick;
  const pick = onPick ?? setOwnPick;
  const selected = product.variants.find((v) => v.id === variantId) ?? firstInStock;
  const href = `/products/${product.slug}`;
  const saving =
    selected && selected.unitPrice < selected.price
      ? Math.round(((selected.price - selected.unitPrice) / selected.price) * 100)
      : 0;
  const label = selected ? `${product.name}, ${selected.packLabel}` : product.name;

  return (
    <article className={cn('group relative flex flex-col', className)}>
      <ProductCardMedia product={product} href={href} priority={priority} saving={saving} />

      <div className="flex flex-1 flex-col pt-3.5">
        <h3 className="text-ink text-[16.5px] leading-snug font-semibold tracking-[-0.01em] [font-stretch:100%] md:text-[17.5px]">
          <Link href={href} className="hover:text-herb line-clamp-2 transition-colors">
            {product.name}
          </Link>
        </h3>

        <p className="text-muted mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px]">
          {product.variants.length === 1 && selected && <span>{selected.packLabel}</span>}
          {product.ratingCount > 0 && (
            <span className="text-ink-soft flex items-center gap-1">
              <Star className="fill-gold text-gold size-3.5" aria-hidden />
              <span className="font-semibold">{product.ratingAverage.toFixed(1)}</span>
              <span className="sr-only">{t('outOf5', { count: product.ratingCount })}</span>
              <span aria-hidden>({product.ratingCount})</span>
            </span>
          )}
        </p>

        {product.variants.length > 1 && (
          <RadioGroup
            className="mt-2.5"
            name={`pack-${product.id}`}
            legend={t('packSizeFor', { name: product.name })}
            hideLegend
            variant="chip"
            value={selected?.id ?? null}
            onChange={pick}
            options={product.variants.map((v) => ({
              value: v.id,
              label: v.packLabel,
              disabled: !v.inStock,
            }))}
          />
        )}

        <ProductCardBuy product={product} selected={selected} label={label} saving={saving} />
        {selected?.lowStock && selected.inStock && (
          <p className="text-terracotta mt-2 text-[13.5px] font-medium">
            {t('onlyLeft', { availableQuantity: selected.availableQuantity })}
          </p>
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
        'grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6',
        columns === 4 ? 'md:grid-cols-3 lg:grid-cols-4' : 'md:grid-cols-3',
        className,
      )}
    >
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < priorityCount} />
      ))}
    </div>
  );
}
