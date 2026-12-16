'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useRef, type ReactNode, type Ref } from 'react';
import { cn } from '@/lib/cn';
import type { ShopCategory } from './shop-utils';

/** One category chip. Shared by the page header and the sticky toolbar. */
export function CategoryChip({
  active,
  onClick,
  children,
  tone = 'light',
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  tone?: 'light' | 'compact';
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'focus-visible:outline-herb inline-flex shrink-0 items-center gap-1.5 rounded-full border whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
        tone === 'compact' ? 'h-8 px-3.5 text-[14px]' : 'h-10 px-4 text-[15px]',
        active
          ? 'border-herb bg-herb text-paper font-semibold'
          : 'border-line-strong text-ink-soft hover:border-ink hover:text-ink',
      )}
    >
      {children}
    </button>
  );
}

/** Breadcrumb, the page title and the category chips that filter the list below. */
export function ShopHeader({
  heading,
  description,
  categories,
  active,
  onSelect,
  ref,
}: {
  heading: string;
  description?: string | null;
  categories: ShopCategory[];
  active: string;
  onSelect: (slug: string) => void;
  ref?: Ref<HTMLDivElement>;
}) {
  const t = useTranslations('components.shop.shopHeader');
  const rail = useRef<HTMLUListElement>(null);

  // On narrow screens the chips scroll sideways: keep the chosen one in view.
  useEffect(() => {
    const list = rail.current;
    const chosen = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!list || !chosen) return;
    const box = list.getBoundingClientRect();
    const item = chosen.getBoundingClientRect();
    if (item.left < box.left || item.right > box.right)
      list.scrollBy({ left: item.left - box.left - 20 });
  }, [active]);

  return (
    <header className="container-page pt-6 md:pt-10">
      <nav aria-label={t('breadcrumb')}>
        <ol className="text-muted flex items-center gap-2 text-[14px]">
          <li>
            <Link href="/" className="hover:text-ink underline-offset-4 hover:underline">
              {t('home')}
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="text-ink">
            {t('shop')}
          </li>
        </ol>
      </nav>
      <h1 className="text-ink mt-4 text-[clamp(2.4rem,5.4vw,4.4rem)] leading-[0.95]">{heading}</h1>
      {description && (
        <p className="text-muted mt-3 max-w-xl text-[17px] leading-relaxed">{description}</p>
      )}

      <div ref={ref} className="mt-6 md:mt-8">
        <ul
          ref={rail}
          aria-label={t('categories')}
          className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0"
        >
          {[
            { slug: '', name: t('allSnacks'), productCount: undefined as number | undefined },
            ...categories,
          ].map((c) => (
            <li key={c.slug || 'all'}>
              <CategoryChip active={active === c.slug} onClick={() => onSelect(c.slug)}>
                {c.name}
                {c.productCount !== undefined && (
                  <span
                    className={cn(
                      'tabular-nums',
                      active === c.slug ? 'text-paper/70' : 'text-faint',
                    )}
                  >
                    {c.productCount}
                  </span>
                )}
              </CategoryChip>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
