'use client';

import { useTranslations } from 'next-intl';
import { ArrowRight, CornerDownLeft, Search, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Spinner } from '@/components/ui/spinner';
import type { NavCategory } from './header';
import { loadRecent, saveRecent } from './recent-searches';
import { SearchBrowse } from './search-browse';
import { SearchResultItem } from './search-result-item';
import { useProductSearch } from './use-product-search';

export function SearchDialog({ open, onClose, categories }: { open: boolean; onClose: () => void; categories: NavCategory[] }) {
  const t = useTranslations('components.layout.searchDialog');
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  const [recent, setRecent] = useState<string[]>([]);
  const term = q.trim();
  const { results, loading, active, setActive } = useProductSearch(term);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      setRecent(loadRecent());
      requestAnimationFrame(() => input.current?.focus());
    }
    if (!open && el.open) el.close();
  }, [open]);

  const matchingCategories = term ? categories.filter((c) => c.name.toLowerCase().includes(term.toLowerCase())) : categories;

  const go = (href: string) => {
    if (term) saveRecent(term);
    onClose();
    setQ('');
    router.push(href);
  };
  const viewAll = () => go(term ? `/products?q=${encodeURIComponent(term)}` : '/products');

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(-1, a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const hit = results[active];
      if (hit) go(`/products/${hit.slug}`);
      else viewAll();
    }
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && onClose()}
      aria-label={t('searchProducts')}
      className="m-0 mx-auto mt-0 max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-ink/45 backdrop:backdrop-blur-sm md:mt-[8vh] md:max-w-3xl"
    >
      <div className="overflow-hidden bg-paper shadow-pop open:animate-fade-in md:rounded-3xl">
        <div className="flex items-center gap-3 border-b border-line px-5 py-4 md:px-7 md:py-5">
          <Search aria-hidden className="size-5 shrink-0 text-gold-deep" />
          <label htmlFor="global-search" className="sr-only">
            {t('searchProducts')}</label>
          <input
            id="global-search"
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            type="search"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls="search-results"
            aria-activedescendant={active >= 0 ? `search-result-${active}` : undefined}
            autoComplete="off"
            placeholder={t('searchBananaWafersBhakharwadiNamkeen')}
            className="h-10 min-w-0 flex-1 bg-transparent font-serif text-[1.35rem] text-ink outline-none placeholder:text-faint md:text-[1.6rem] [&::-webkit-search-cancel-button]:hidden"
          />
          {loading && <Spinner className="size-5 text-muted" label={t('searching')} />}
          <button type="button" onClick={onClose} aria-label={t('closeSearch')} className="inline-flex size-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-cream hover:text-ink">
            <X className="size-5" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto px-3 py-4 md:px-5">
          {term.length < 2 ? (
            <SearchBrowse recent={recent} categories={categories} onPickRecent={setQ} onGo={go} />
          ) : (
            <div className="flex flex-col gap-5">
              {matchingCategories.length > 0 && (
                <ul className="flex flex-wrap gap-2 px-2">
                  {matchingCategories.map((c) => (
                    <li key={c.slug}>
                      <button type="button" onClick={() => go(`/categories/${c.slug}`)} className="inline-flex h-8 items-center rounded-full bg-herb-soft px-3.5 text-[13px] font-medium text-herb transition-colors hover:bg-herb hover:text-paper">
                        {t('in', { name: c.name })}</button>
                    </li>
                  ))}
                </ul>
              )}
              {results.length > 0 ? (
                <ul id="search-results" role="listbox" aria-label={t('matchingProducts')} className="flex flex-col gap-1">
                  {results.map((p, i) => (
                    <SearchResultItem key={p.id} product={p} index={i} active={i === active} term={term} onActivate={() => setActive(i)} onSelect={() => go(`/products/${p.slug}`)} />
                  ))}
                </ul>
              ) : (
                !loading && (
                  <div className="px-2 py-10 text-center">
                    <p className="font-serif text-2xl">{t('noMatchesFor', { term })}</p>
                    <p className="mt-2 text-[15px] text-muted">{t('tryAShorterWordOr')}</p>
                  </div>
                )
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line bg-ivory px-5 py-3.5 md:px-7">
          <p className="hidden items-center gap-3 text-[12px] text-muted sm:flex">
            <kbd className="rounded border border-line-strong bg-paper px-1.5 py-0.5 font-sans">↑</kbd>
            <kbd className="rounded border border-line-strong bg-paper px-1.5 py-0.5 font-sans">↓</kbd>  {t('toMove')}<kbd className="ml-2 inline-flex items-center rounded border border-line-strong bg-paper px-1.5 py-0.5"><CornerDownLeft className="size-3" /></kbd>  {t('toOpen')}</p>
          <button type="button" onClick={viewAll} className="ml-auto inline-flex h-10 items-center gap-2 rounded-full bg-herb px-5 text-[14px] font-semibold text-paper transition-colors hover:bg-herb-deep">
            {term ? t('viewAllResultsFor', { term }) : t('browseAllProducts')} <ArrowRight className="size-4" />
          </button>
        </div>
      </div>
    </dialog>
  );
}
