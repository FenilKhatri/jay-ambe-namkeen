'use client';

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import type { ProductCardDTO } from '@jan/shared';
import { cn } from '@/lib/cn';
import { money } from '@/lib/format';

/** Highlights the matched part of a product name. */
function Highlight({ text, query }: { text: string; query: string }) {
  const i = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-gold-soft px-0.5 text-ink">{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  );
}

interface SearchResultItemProps {
  product: ProductCardDTO;
  index: number;
  active: boolean;
  term: string;
  onActivate: () => void;
  onSelect: () => void;
}

export function SearchResultItem({ product: p, index: i, active, term, onActivate, onSelect }: SearchResultItemProps) {
  const t = useTranslations('components.layout.searchResultItem');
  const from = p.variants[0];
  return (
    <li id={`search-result-${i}`} role="option" aria-selected={active}>
      <button
        type="button"
        onMouseEnter={onActivate}
        onClick={onSelect}
        className={cn('flex w-full items-center gap-4 rounded-2xl p-2.5 text-left transition-colors', active ? 'bg-cream' : 'hover:bg-cream/70')}
      >
        <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-cream">
          {p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="64px" className="object-cover" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-serif text-[1.1rem] text-ink">
            <Highlight text={p.name} query={term} />
          </span>
          <span className="block text-[13px] text-muted">
            {p.category?.name}
            {p.variants.length > 1 ? t('packSizes', { length: p.variants.length }) : from ? ` · ${from.packLabel}` : ''}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end">
          {from && <span className="font-semibold tabular-nums text-gold-deep">{p.variants.length > 1 ? t('from') : ''}{money(from.unitPrice)}</span>}
          {!p.inStock && <span className="text-[12px] text-terracotta">{t('soldOut')}</span>}
        </span>
      </button>
    </li>
  );
}
