'use client';

import { useTranslations } from 'next-intl';
import { Search } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ProductFacets } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { RadioGroup, Switch, ToggleChip } from '@/components/ui/choice';
import { packLabel, type UpdateQuery } from './product-browser-utils';

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="py-5 first:pt-4 last:pb-1">
      <h3 className="mb-3 text-[14px] font-semibold text-ink">{title}</h3>
      {children}
    </section>
  );
}

/** Search, price, pack size, rating and stock filters (sidebar on desktop, dialog on mobile). */
export function FilterPanel({
  search,
  setSearch,
  query,
  facets,
  update,
}: {
  search: string;
  setSearch: (value: string) => void;
  query: Record<string, string>;
  facets: ProductFacets | null;
  update: UpdateQuery;
}) {
  const t = useTranslations('components.product.filterPanel');
  const priceMax = facets ? Math.ceil(facets.priceRange.max / 100) : 0;
  return (
    <div className="flex flex-col divide-y divide-line">
      <FilterGroup title={t('search')}>
        <label className="flex h-11 items-center gap-2 rounded-lg border border-line-strong/70 bg-paper px-3.5 transition-colors focus-within:border-herb focus-within:ring-2 focus-within:ring-gold/30">
          <Search className="size-4 text-muted" aria-hidden />
          <span className="sr-only">{t('searchProducts')}</span>
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('nameOrIngredient')} className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint" />
        </label>
      </FilterGroup>

      {priceMax > 0 && (
        <FilterGroup title={t('price')}>
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const toPaise = (v: FormDataEntryValue | null) => (v && String(v).trim() !== '' ? String(Math.max(0, Math.round(Number(v) * 100))) : null);
              update({ minPrice: toPaise(fd.get('min')), maxPrice: toPaise(fd.get('max')) });
            }}
          >
            {(['min', 'max'] as const).map((name) => (
              <label key={name} className="flex h-10 min-w-0 flex-1 items-center gap-1 rounded-lg border border-line-strong/70 bg-paper px-3 focus-within:border-herb">
                <span className="text-[13px] text-muted">₹</span>
                <span className="sr-only">{name === 'min' ? t('minimumPrice') : t('maximumPrice')}</span>
                <input name={name} type="number" min={0} inputMode="numeric" defaultValue={query[name === 'min' ? 'minPrice' : 'maxPrice'] ? Number(query[name === 'min' ? 'minPrice' : 'maxPrice']) / 100 : ''} placeholder={name === 'min' ? t('min') : String(priceMax)} className="w-full min-w-0 bg-transparent text-[14px] outline-none" />
              </label>
            ))}
            <Button type="submit" variant="outline" size="sm" className="h-10">
              {t('apply')}</Button>
          </form>
        </FilterGroup>
      )}

      {facets && facets.packSizes.length > 0 && (
        <FilterGroup title={t('packSize')}>
          <div className="flex flex-wrap gap-2">
            {facets.packSizes.map((p) => (
              <ToggleChip key={p} pressed={query.pack === p} onClick={() => update({ pack: query.pack === p ? null : p })}>
                {packLabel(p)}
              </ToggleChip>
            ))}
          </div>
        </FilterGroup>
      )}

      <FilterGroup title={t('customerRating')}>
        <RadioGroup<'any' | '4' | '3'>
          name="rating"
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
      </FilterGroup>

      <FilterGroup title={t('availability')}>
        <Switch label={t('inStockOnly')} checked={query.inStock === 'true'} onChange={(on) => update({ inStock: on ? 'true' : null })} />
      </FilterGroup>
    </div>
  );
}
