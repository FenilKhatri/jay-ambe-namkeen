'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { PRODUCT_SORT_LABELS, PRODUCT_SORTS, type ProductFacets, type ProductSort } from '@jan/shared';
import { packLabel, type UpdateQuery } from '@/components/product/product-browser-utils';
import { Button } from '@/components/ui/button';
import { RadioGroup, Switch, ToggleChip } from '@/components/ui/choice';
import { cn } from '@/lib/cn';

function Group({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={className}>
      <h3 className="text-herb-deep mb-3 font-serif text-[1.05rem]">{title}</h3>
      {children}
    </section>
  );
}

/**
 * Pack size, price, rating and stock. Rendered as a drawer of columns on desktop
 * and as a stacked sheet (which also holds sorting) on smaller screens.
 */
export function ShopFilters({
  query,
  facets,
  update,
  layout,
}: {
  query: Record<string, string>;
  facets: ProductFacets | null;
  update: UpdateQuery;
  layout: 'columns' | 'sheet';
}) {
  const L = useLabel();
  const t = useTranslations('components.shop.shopFilters');
  const priceMax = facets ? Math.ceil(facets.priceRange.max / 100) : 0;
  const sheet = layout === 'sheet';

  return (
    <div
      className={cn(
        sheet
          ? 'divide-line flex flex-col divide-y [&>section]:py-5'
          : 'grid grid-cols-[1.5fr_1.2fr_1fr_0.8fr] gap-10',
      )}
    >
      {sheet && (
        <Group title={t('sortBy')}>
          <RadioGroup<ProductSort>
            name="sheet-sort"
            legend={t('sortProducts')}
            hideLegend
            value={(query.sort as ProductSort | undefined) ?? 'newest'}
            onChange={(v) => update({ sort: v === 'newest' ? null : v })}
            options={PRODUCT_SORTS.map((s) => ({ value: s, label: L(PRODUCT_SORT_LABELS[s]) }))}
          />
        </Group>
      )}

      {facets && facets.packSizes.length > 0 && (
        <Group title={t('packSize')}>
          <div className="flex flex-wrap gap-2">
            {facets.packSizes.map((p) => (
              <ToggleChip key={p} pressed={query.pack === p} onClick={() => update({ pack: query.pack === p ? null : p })}>
                {packLabel(p)}
              </ToggleChip>
            ))}
          </div>
        </Group>
      )}

      {priceMax > 0 && (
        <Group title={t('price')}>
          <form
            // Re-mount when the applied range changes so cleared filters also clear the boxes.
            key={`${query.minPrice ?? ''}-${query.maxPrice ?? ''}`}
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const toPaise = (v: FormDataEntryValue | null) =>
                v && String(v).trim() !== '' ? String(Math.max(0, Math.round(Number(v) * 100))) : null;
              update({ minPrice: toPaise(fd.get('min')), maxPrice: toPaise(fd.get('max')) });
            }}
          >
            {(['min', 'max'] as const).map((name) => {
              const applied = query[name === 'min' ? 'minPrice' : 'maxPrice'];
              return (
                <label key={name} className="border-line-strong bg-paper focus-within:border-herb flex h-10 min-w-0 flex-1 items-center gap-1 rounded-md border px-3">
                  <span className="text-muted text-[13px]">₹</span>
                  <span className="sr-only">{name === 'min' ? t('minimumPrice') : t('maximumPrice')}</span>
                  <input
                    name={name}
                    type="number"
                    min={0}
                    inputMode="numeric"
                    defaultValue={applied ? Number(applied) / 100 : ''}
                    placeholder={name === 'min' ? t('min') : String(priceMax)}
                    className="w-full min-w-0 bg-transparent text-[16px] outline-none md:text-[14px]"
                  />
                </label>
              );
            })}
            <Button type="submit" variant="outline" size="sm" className="h-10">
              {t('apply')}</Button>
          </form>
        </Group>
      )}

      <Group title={t('customerRating')}>
        <RadioGroup<'any' | '4' | '3'>
          name={`${layout}-rating`}
          legend={t('minimumRating')}
          hideLegend
          value={(query.rating as '4' | '3' | undefined) ?? 'any'}
          onChange={(v) => update({ rating: v === 'any' ? null : v })}
          options={[
            { value: 'any', label: t('anyRating') },
            { value: '4', label: t('n4Above') },
            { value: '3', label: t('n3Above') },
          ]}
        />
      </Group>

      <Group title={t('availability')}>
        <Switch label={t('inStockOnly')} checked={query.inStock === 'true'} onChange={(on) => update({ inStock: on ? 'true' : null })} />
      </Group>
    </div>
  );
}
