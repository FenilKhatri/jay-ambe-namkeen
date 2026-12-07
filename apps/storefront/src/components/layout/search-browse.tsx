'use client';

import { useTranslations } from 'next-intl';
import { ArrowRight, Clock } from 'lucide-react';
import type { NavCategory } from './header';

interface SearchBrowseProps {
  recent: string[];
  categories: NavCategory[];
  onPickRecent: (q: string) => void;
  onGo: (href: string) => void;
}

/** Shown before the shopper has typed enough to search: recent searches + all categories. */
export function SearchBrowse({ recent, categories, onPickRecent, onGo }: SearchBrowseProps) {
  const t = useTranslations('components.layout.searchBrowse');
  return (
    <div className="flex flex-col gap-7 px-2 py-2">
      {recent.length > 0 && (
        <section>
          <h3 className="mb-3 text-[13px] font-semibold text-muted">{t('recentSearches')}</h3>
          <ul className="flex flex-wrap gap-2">
            {recent.map((r) => (
              <li key={r}>
                <button type="button" onClick={() => onPickRecent(r)} className="inline-flex h-9 items-center gap-2 rounded-full border border-line-strong/70 px-4 text-[14px] text-ink-soft transition-colors hover:border-herb hover:text-ink">
                  <Clock className="size-3.5" /> {r}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h3 className="mb-3 text-[13px] font-semibold text-muted">{t('browseCategories')}</h3>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {categories.map((c) => (
            <li key={c.slug}>
              <button type="button" onClick={() => onGo(`/categories/${c.slug}`)} className="group flex w-full items-center justify-between rounded-xl border border-line bg-ivory px-4 py-3.5 text-left font-serif text-[1.05rem] transition-colors hover:border-herb hover:bg-paper">
                {c.name}
                <ArrowRight className="size-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-herb" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
