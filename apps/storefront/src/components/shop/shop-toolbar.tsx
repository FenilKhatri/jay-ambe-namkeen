'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PRODUCT_SORT_LABELS, PRODUCT_SORTS, type ProductFacets, type ProductSort } from '@jan/shared';
import type { UpdateQuery } from '@/components/product/product-browser-utils';
import { Switch } from '@/components/ui/choice';
import { Dropdown } from '@/components/ui/dropdown';
import { cn } from '@/lib/cn';
import { ShopFilters } from './shop-filters';
import { focusRing, type ShopCategory, type ShopView } from './shop-utils';
import styles from './shop.module.css';

const VIEWS = [
  { value: 'photos', label: 'Photos', Icon: LayoutGrid },
  { value: 'list', label: 'Rate list', Icon: List },
] as const;

/** Search, filters, view and sort. Sticks under the site header and follows the shopper. */
export function ShopToolbar({
  search,
  setSearch,
  query,
  facets,
  update,
  categories,
  onCategory,
  showCategories,
  view,
  setView,
  pending,
  onOpenSheet,
}: {
  search: string;
  setSearch: (value: string) => void;
  query: Record<string, string>;
  facets: ProductFacets | null;
  update: UpdateQuery;
  categories: ShopCategory[];
  onCategory: (slug: string) => void;
  /** True once the counter has scrolled away, so category switching stays within reach. */
  showCategories: boolean;
  view: ShopView;
  setView: (view: ShopView) => void;
  pending: boolean;
  onOpenSheet: () => void;
}) {
  const L = useLabel();
  const t = useTranslations('components.shop.shopToolbar');
  const [drawer, setDrawer] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const filterCount = ['pack', 'minPrice', 'maxPrice', 'rating', 'inStock'].filter((k) => query[k]).length;

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setDrawer(false);
      trigger.current?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      if (!bar.current?.contains(e.target as Node)) setDrawer(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [drawer]);

  const categoriesVisible = showCategories && !drawer;
  const badge = filterCount > 0 && (
    <span className="bg-herb text-paper inline-flex size-5 items-center justify-center rounded-full text-[11px] font-semibold">{filterCount}</span>
  );

  return (
    <div ref={bar} className="border-line bg-ivory/95 sticky top-[73px] z-30 border-b backdrop-blur-md md:top-[89px]">
      {pending && (
        <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 overflow-hidden">
          <span className={cn(styles.progress, 'bg-herb block h-full w-1/4')} />
        </span>
      )}

      <div className="container-page flex h-16 items-center gap-2 md:gap-3">
        <label className="border-line-strong bg-paper focus-within:border-herb focus-within:ring-gold/40 flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full border px-4 focus-within:ring-3 lg:max-w-[22rem]">
          <Search className="text-herb size-[18px] shrink-0" strokeWidth={1.7} aria-hidden />
          <span className="sr-only">{t('searchProducts')}</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('nameOrIngredient')}
            className="placeholder:text-muted h-full min-w-0 flex-1 bg-transparent text-[16px] outline-none md:text-[15px] [&::-webkit-search-cancel-button]:hidden"
          />
          {search && (
            <button type="button" onClick={() => setSearch('')} aria-label={t('clearSearch')} className={cn('text-muted hover:text-herb -mr-2 inline-flex size-8 items-center justify-center rounded-full', focusRing)}>
              <X className="size-4" />
            </button>
          )}
        </label>

        <button
          type="button"
          onClick={onOpenSheet}
          aria-label={filterCount ? t('sortAndFilterApplied', { filterCount }) : t('sortAndFilter')}
          className={cn('border-line-strong bg-paper text-herb inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 lg:hidden', focusRing)}
        >
          <SlidersHorizontal className="size-[18px]" aria-hidden />
          {badge}
        </button>

        <button
          ref={trigger}
          type="button"
          onClick={() => {
            const toolbar = bar.current;
            if (!drawer && toolbar && toolbar.getBoundingClientRect().top > window.innerHeight * 0.3) {
              const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
              toolbar.parentElement?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
            }
            setDrawer(!drawer);
          }}
          aria-expanded={drawer}
          aria-controls="shop-filter-drawer"
          className={cn(
            'hidden h-11 items-center gap-2 rounded-full border px-5 text-[14px] font-semibold transition-colors lg:inline-flex',
            drawer ? 'border-herb bg-herb text-paper' : 'border-line-strong bg-paper text-herb hover:border-herb',
            focusRing,
          )}
        >
          <SlidersHorizontal className="size-4" aria-hidden />
          {t('filters')}{!drawer && badge}
        </button>

        <div className="ml-2 hidden lg:block">
          <Switch label={t('inStockOnly')} checked={query.inStock === 'true'} onChange={(on) => update({ inStock: on ? 'true' : null })} />
        </div>

        <div className="flex shrink-0 items-center gap-3 lg:ml-auto">
          <div role="group" aria-label={t('chooseView')} className="border-line-strong bg-paper flex h-11 items-center rounded-full border p-1">
            {VIEWS.map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setView(value)}
                aria-pressed={view === value}
                aria-label={L(label)}
                className={cn(
                  'inline-flex h-full items-center gap-2 rounded-full px-2.5 text-[13px] font-semibold transition-colors xl:px-3.5',
                  view === value ? 'bg-herb-soft text-herb' : 'text-muted hover:text-herb',
                  focusRing,
                )}
              >
                <Icon className="size-4" aria-hidden />
                <span className="hidden xl:inline">{L(label)}</span>
              </button>
            ))}
          </div>
          <div className="hidden lg:block">
            <Dropdown<ProductSort>
              ariaLabel="Sort products"
              appearance="inline"
              size="sm"
              align="end"
              prefix={t('sort')}
              value={(query.sort as ProductSort | undefined) ?? 'newest'}
              onChange={(v) => update({ sort: v === 'newest' ? null : v })}
              options={PRODUCT_SORTS.map((s) => ({ value: s, label: L(PRODUCT_SORT_LABELS[s]) }))}
            />
          </div>
        </div>
      </div>

      {drawer && (
        <div id="shop-filter-drawer" role="region" aria-label={t('filters')} className="border-line bg-paper absolute inset-x-0 top-full hidden border-y shadow-[0_30px_40px_-28px_rgb(60_8_18/0.45)] lg:block">
          <div className="container-page max-h-[60vh] overflow-y-auto py-7">
            <ShopFilters layout="columns" query={query} facets={facets} update={update} />
          </div>
        </div>
      )}

      <nav
        aria-label={t('switchCategory')}
        inert={!categoriesVisible}
        className={cn(
          'border-herb-deep bg-herb-deep absolute inset-x-0 top-full border-t transition-[opacity,translate,visibility] duration-200 motion-reduce:transition-none',
          categoriesVisible ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0',
        )}
      >
        <ul className="container-page no-scrollbar flex gap-1 overflow-x-auto py-1.5">
          {[{ slug: '', name: t('allSnacks') }, ...categories].map((c) => {
            const active = (query.category ?? '') === c.slug;
            return (
              <li key={c.slug || 'all'} className="shrink-0">
                <button
                  type="button"
                  onClick={() => onCategory(c.slug)}
                  aria-pressed={active}
                  className={cn(
                    'focus-visible:outline-gold h-8 rounded-full px-3.5 text-[13.5px] transition-colors focus-visible:outline-2',
                    active ? 'bg-gold text-herb-deep font-semibold' : 'text-paper/85 hover:text-gold',
                  )}
                >
                  {c.name}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
