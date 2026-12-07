'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { SlidersHorizontal, X } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { PRODUCT_SORT_LABELS, PRODUCT_SORTS, type CursorPage, type ProductCardDTO, type ProductFacets, type ProductSort } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Dropdown } from '@/components/ui/dropdown';
import { EmptyState } from '@/components/ui/misc';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/cn';
import { CategoryRail } from './category-rail';
import { FilterPanel } from './filter-panel';
import { chipLabel, FILTER_KEYS, type BrowserCategory } from './product-browser-utils';
import { ProductGrid } from './product-card';
import { useProductFeed } from './use-product-feed';

export type { BrowserCategory } from './product-browser-utils';

interface ProductBrowserProps {
  initial: CursorPage<ProductCardDTO>;
  facets: ProductFacets | null;
  categories: BrowserCategory[];
  /** Current query string (already validated server-side). */
  query: Record<string, string>;
  /** When set, category is fixed by the route (/categories/[slug]). */
  fixedCategory?: string;
}

export function ProductBrowser({ initial, facets, categories, query, fixedCategory }: ProductBrowserProps) {
  const L = useLabel();
  const tl = useTranslations('components.product.productBrowser');
  const router = useRouter();
  const pathname = usePathname();
  const { items, cursor, loadingMore, loadError, setLoadError, sentinel } = useProductFeed(initial, query, fixedCategory);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [search, setSearch] = useState(query.q ?? '');
  const [isPending, startTransition] = useTransition();

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(query);
    if (fixedCategory) next.delete('category');
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    next.delete('cursor');
    const qs = next.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  // Debounced search: URL (and therefore server results) update 350ms after typing stops.
  useEffect(() => {
    if ((query.q ?? '') === search.trim()) return;
    const t = window.setTimeout(() => update({ q: search.trim() || null }), 350);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const activeFilters = FILTER_KEYS.filter((k) => query[k] && !(k === 'category' && fixedCategory));
  const clearAll = () => {
    setSearch('');
    update(Object.fromEntries(FILTER_KEYS.filter((k) => !(k === 'category' && fixedCategory)).map((k) => [k, null])));
  };

  return (
    <div className="flex flex-col gap-10">
      <CategoryRail categories={categories} active={query.category ?? ''} onSelect={(slug) => update({ category: slug || null })} fixed={fixedCategory} />

      <div className="grid gap-8 lg:grid-cols-[272px_minmax(0,1fr)] lg:gap-10">
        <aside className="hidden lg:block" aria-label={tl('filters')}>
          <div className="sticky top-28 rounded-2xl border border-line bg-paper p-5">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="font-serif text-xl">{tl('refine')}</h2>
              {activeFilters.length > 0 && (
                <button type="button" onClick={clearAll} className="text-[13px] text-gold-deep underline-offset-4 hover:underline">
                  {tl('clearAll')}</button>
              )}
            </div>
            <FilterPanel search={search} setSearch={setSearch} query={query} facets={facets} update={update} />
          </div>
        </aside>

        <div>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" pill className="lg:hidden" icon={<SlidersHorizontal className="size-4" />} onClick={() => setFiltersOpen(true)}>
                {tl('filters2', { value: activeFilters.length > 0 ? ` (${activeFilters.length})` : '' })}</Button>
              <p className="text-[14px] text-muted" aria-live="polite">
                <span className="font-semibold text-ink">{items.length}</span>
                {cursor ? '+' : ''}  {tl('product')}{items.length === 1 ? '' : 's'}
              </p>
              {activeFilters.map((k) => (
                <button key={k} type="button" onClick={() => (k === 'q' ? setSearch('') : update({ [k]: null }))} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-herb-soft px-3 text-[13px] font-medium text-herb transition-colors hover:bg-herb hover:text-paper">
                  {chipLabel(k, query[k] ?? '', categories)}
                  <X className="size-3.5" aria-label={tl('removeFilter')} />
                </button>
              ))}
            </div>
            <Dropdown<ProductSort>
              ariaLabel="Sort products"
              appearance="inline"
              size="sm"
              align="end"
              prefix={tl('sort')}
              value={(query.sort as ProductSort | undefined) ?? 'newest'}
              onChange={(v) => update({ sort: v === 'newest' ? null : v })}
              options={PRODUCT_SORTS.map((s) => ({ value: s, label: L(PRODUCT_SORT_LABELS[s]) }))}
            />
          </div>

          <div className={cn('transition-opacity duration-200', isPending && 'opacity-50')} aria-busy={isPending}>
            {items.length === 0 ? (
              <EmptyState
                title={tl('nothingMatchesJustYet')}
                description={tl('tryADifferentSearchOr')}
                action={activeFilters.length > 0 ? <Button variant="outline" pill onClick={clearAll}>{tl('clearFilters')}</Button> : undefined}
              />
            ) : (
              <ProductGrid products={items} priorityCount={3} columns={3} />
            )}
          </div>

          <div ref={sentinel} className="flex justify-center py-12" aria-live="polite">
            {loadingMore && <Spinner className="size-6 text-muted" label={tl('loadingMoreProducts')} />}
            {loadError && (
              <Button variant="outline" size="sm" pill onClick={() => setLoadError(false)}>
                {tl('couldnTLoadMoreRetry')}</Button>
            )}
            {!cursor && items.length > 6 && <p className="font-serif text-lg italic text-muted">{tl('thatSTheWholePantry')}</p>}
          </div>
        </div>
      </div>

      <Dialog open={filtersOpen} onClose={() => setFiltersOpen(false)} title={tl('refineProducts')} side="left">
        <FilterPanel search={search} setSearch={setSearch} query={query} facets={facets} update={update} />
        <Button className="mt-8 w-full" pill onClick={() => setFiltersOpen(false)}>
          {tl('showResults')}</Button>
      </Dialog>
    </div>
  );
}
