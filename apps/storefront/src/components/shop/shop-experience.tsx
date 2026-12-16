'use client';

import { useTranslations } from 'next-intl';
import { X } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useOptimistic, useRef, useState, useSyncExternalStore, useTransition } from 'react';
import type { CursorPage, ProductCardDTO, ProductFacets } from '@jan/shared';
import { chipLabel, FILTER_KEYS } from '@/components/product/product-browser-utils';
import { useProductFeed } from '@/components/product/use-product-feed';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/misc';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/cn';
import { ProductCard } from '@/components/product/product-card';
import { ShopFilters } from './shop-filters';
import { ShopHeader } from './shop-header';
import { ProductRow } from './shop-product';
import { ShopToolbar } from './shop-toolbar';
import { focusRing, selectedVariant, type ShopCategory, type ShopView } from './shop-utils';

const VIEW_KEY = 'jay-ambe:shop-view';
const viewListeners = new Set<() => void>();
let chosenView: ShopView | null = null;

/** Storage can be unavailable, so reading and writing it is allowed to fail. */
function readView(): ShopView {
  if (chosenView) return chosenView;
  try {
    return window.localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'photos';
  } catch {
    return 'photos';
  }
}

function subscribeView(listener: () => void) {
  viewListeners.add(listener);
  return () => {
    viewListeners.delete(listener);
  };
}

function chooseView(next: ShopView) {
  chosenView = next;
  try {
    window.localStorage.setItem(VIEW_KEY, next);
  } catch {}
  viewListeners.forEach((listener) => listener());
}

export function ShopExperience({
  initial,
  facets,
  categories,
  query,
}: {
  initial: CursorPage<ProductCardDTO>;
  facets: ProductFacets | null;
  categories: ShopCategory[];
  /** Current query string (already validated server-side). */
  query: Record<string, string>;
  freeDeliveryThreshold?: number;
}) {
  const tl = useTranslations('components.shop.shopExperience');
  const router = useRouter();
  const pathname = usePathname();
  const { items, cursor, loadingMore, loadError, setLoadError, sentinel } = useProductFeed(initial, query, undefined);
  const [isPending, startTransition] = useTransition();
  // Controls respond at once; the product list follows when the server answers.
  const [shownQuery, setShownQuery] = useOptimistic(query);
  const latestQuery = useRef(query);
  const [search, setSearch] = useState(query.q ?? '');
  const sentSearch = useRef(query.q ?? '');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [picked, setPicked] = useState<Record<string, string>>({});
  // Photos or rate list, remembered for this visitor.
  const view = useSyncExternalStore(subscribeView, readView, (): ShopView => 'photos');
  const counter = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLElement>(null);
  const [counterGone, setCounterGone] = useState(false);

  useEffect(() => {
    latestQuery.current = shownQuery;
  }, [shownQuery]);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(latestQuery.current);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    next.delete('cursor');
    const nextQuery = Object.fromEntries(next);
    latestQuery.current = nextQuery;
    if ('q' in patch) sentSearch.current = patch.q ?? '';
    if ('pack' in patch) setPicked({});
    const qs = next.toString();
    startTransition(() => {
      setShownQuery(nextQuery);
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  };

  // Debounced search: URL (and therefore server results) update 350ms after typing stops.
  useEffect(() => {
    if (search.trim() === sentSearch.current) return;
    const t = window.setTimeout(() => update({ q: search.trim() || null }), 350);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // Keep the box in step when the URL changes from elsewhere (back button, header search).
  useEffect(() => {
    if (isPending) return;
    const q = query.q ?? '';
    if (q !== sentSearch.current) {
      sentSearch.current = q;
      setSearch(q);
    }
  }, [query.q, isPending]);

  useEffect(() => {
    const el = counter.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry && setCounterGone(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { rootMargin: '-140px 0px 0px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const chooseCategory = (slug: string) => {
    update({ category: slug || null });
    const el = results.current;
    if (!el) return;
    const { top } = el.getBoundingClientRect();
    // Bring the results into view only when the shopper couldn't otherwise see them change.
    if (top < 0 || top > window.innerHeight * 0.6) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const activeFilters = FILTER_KEYS.filter((k) => shownQuery[k]);
  // The category already shows in the counter and the heading, so it gets no chip of its own.
  const chips = activeFilters.filter((k) => k !== 'category');
  const clearAll = () => {
    setSearch('');
    update(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])));
  };

  const category = categories.find((c) => c.slug === query.category);
  const heading = category?.name ?? (query.q ? tl('resultsFor', { q: query.q }) : tl('allSnacks'));

  const productProps = (product: ProductCardDTO) => ({
    product,
    selected: selectedVariant(product, picked[product.id], query.pack),
    onPick: (variantId: string) => setPicked((p) => ({ ...p, [product.id]: variantId })),
  });

  return (
    <>
      <ShopHeader ref={counter} heading={heading} description={category?.description} categories={categories} active={shownQuery.category ?? ''} onSelect={chooseCategory} />

      {/* The toolbar sticks for as long as this wrapper is on screen. */}
      <section ref={results} aria-label={tl('products')} className="mt-6 scroll-mt-16 md:scroll-mt-[72px]">
        <ShopToolbar
          search={search}
          setSearch={setSearch}
          query={shownQuery}
          facets={facets}
          update={update}
          categories={categories}
          onCategory={chooseCategory}
          showCategories={counterGone}
          view={view}
          setView={chooseView}
          pending={isPending}
          onOpenSheet={() => setSheetOpen(true)}
        />

        <div className="container-page pt-6 pb-8 md:pt-8">
          <p className="text-muted mb-6 text-[15px] tabular-nums" aria-live="polite">
            {tl('product', { length: items.length, value: cursor ? '+' : '', value2: items.length === 1 ? '' : 's' })}
          </p>

          {chips.length > 0 && (
            <ul aria-label={tl('appliedFilters')} className="-mt-1 mb-6 flex flex-wrap items-center gap-2">
              {chips.map((k) => (
                <li key={k}>
                  <button
                    type="button"
                    onClick={() => {
                      if (k === 'q') setSearch('');
                      update({ [k]: null });
                    }}
                    className={cn('bg-herb-soft text-herb-deep hover:bg-herb hover:text-paper inline-flex h-9 items-center gap-2 rounded-full pr-3 pl-3.5 text-[14px] font-medium transition-colors', focusRing)}
                  >
                    {chipLabel(k, shownQuery[k] ?? '', categories)}
                    <X className="size-3.5" aria-label={tl('removeFilter')} />
                  </button>
                </li>
              ))}
              <li>
                <button type="button" onClick={clearAll} className={cn('text-herb h-9 px-2 text-[14px] font-semibold underline underline-offset-4', focusRing)}>
                  {tl('clearAll')}</button>
              </li>
            </ul>
          )}

          <div className={cn('transition-opacity duration-200', isPending && 'opacity-45')} aria-busy={isPending}>
            {items.length === 0 ? (
              <EmptyState
                title={tl('nothingMatchesJustYet')}
                description={tl('tryADifferentSearchOr')}
                action={
                  activeFilters.length > 0 ? (
                    <Button variant="outline" pill onClick={clearAll}>
                      {tl('clearFilters')}</Button>
                  ) : undefined
                }
              />
            ) : view === 'list' ? (
              <div className="border-ink border-t">
                {items.map((p, i) => (
                  <ProductRow key={p.id} {...productProps(p)} priority={i < 3} />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4 xl:gap-y-12">
                {items.map((p, i) => {
                  const { selected, onPick } = productProps(p);
                  return <ProductCard key={p.id} product={p} priority={i < 4} selectedId={selected?.id} onPick={onPick} />;
                })}
              </div>
            )}
          </div>

          <div ref={sentinel} className="flex min-h-24 items-center justify-center py-8" aria-live="polite">
            {loadingMore && <Spinner className="text-herb size-6" label={tl('loadingMoreProducts')} />}
            {loadError && (
              <Button variant="outline" size="sm" pill onClick={() => setLoadError(false)}>
                {tl('couldnTLoadMoreRetry')}</Button>
            )}
            {!cursor && items.length > 6 && <p className="text-muted text-[15px]">{tl('thatSEverythingOnThe')}</p>}
          </div>
        </div>
      </section>

      <Dialog open={sheetOpen} onClose={() => setSheetOpen(false)} title={tl('sortAndFilter')} side="left">
        <ShopFilters layout="sheet" query={shownQuery} facets={facets} update={update} />
        <Button className="mt-6 w-full" pill onClick={() => setSheetOpen(false)}>
          {tl('showResults')}</Button>
      </Dialog>
    </>
  );
}
