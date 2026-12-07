'use client';

import { useTranslations } from 'next-intl';
import { Search } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { ImageDTO } from '@jan/shared';
import { cn } from '@/lib/cn';
import type { BrowserCategory } from './product-browser-utils';

/** Category quick-filter rail with real category photography. */
export function CategoryRail({ categories, active, onSelect, fixed }: { categories: BrowserCategory[]; active: string; onSelect: (slug: string) => void; fixed?: string }) {
  const t = useTranslations('components.product.categoryRail');
  const item = (c: { slug: string; name: string; image?: ImageDTO | null }, isActive: boolean, content: ReactNode) =>
    fixed ? (
      <Link key={c.slug || 'all'} href={c.slug ? `/categories/${c.slug}` : '/products'} aria-current={isActive ? 'page' : undefined} className="group flex shrink-0 flex-col items-center gap-2">
        {content}
      </Link>
    ) : (
      <button key={c.slug || 'all'} type="button" onClick={() => onSelect(c.slug)} aria-pressed={isActive} className="group flex shrink-0 flex-col items-center gap-2">
        {content}
      </button>
    );
  return (
    <nav aria-label={t('categories')} className="-mx-5 overflow-x-auto px-5 pb-1 no-scrollbar md:mx-0 md:px-0">
      <div className="flex gap-5 md:gap-7">
        {[{ slug: '', name: t('allProducts'), image: null, productCount: 0 }, ...categories].map((c) => {
          const isActive = (fixed ?? active) === c.slug;
          return item(
            c,
            isActive,
            <>
              <span className={cn('relative flex size-[72px] items-center justify-center overflow-hidden rounded-full border-2 bg-cream transition-[border-color,transform] duration-300 group-hover:-translate-y-0.5 md:size-20', isActive ? 'border-gold' : 'border-transparent group-hover:border-line-strong')}>
                {c.image ? <Image src={c.image.url} alt="" fill sizes="80px" className="object-cover" /> : <Search className="size-6 text-herb" strokeWidth={1.4} />}
              </span>
              <span className={cn('whitespace-nowrap text-[13px]', isActive ? 'font-semibold text-ink' : 'text-ink-soft group-hover:text-ink')}>{c.name}</span>
            </>,
          );
        })}
      </div>
    </nav>
  );
}
