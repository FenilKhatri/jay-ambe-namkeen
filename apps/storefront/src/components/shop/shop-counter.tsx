'use client';

import { useTranslations } from 'next-intl';
import { Truck, Wallet, Wheat } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef, type CSSProperties, type ReactNode, type Ref } from 'react';
import { formatPaise } from '@jan/shared';
import { cn } from '@/lib/cn';
import type { ShopCategory } from './shop-utils';
import styles from './shop.module.css';

/**
 * The display counter: one cabinet, one compartment per category, each with its name plate.
 * It is the page's category navigation.
 */
export function ShopCounter({
  categories,
  active,
  onSelect,
  freeDeliveryThreshold,
  ref,
}: {
  categories: ShopCategory[];
  active: string;
  onSelect: (slug: string) => void;
  freeDeliveryThreshold: number;
  ref?: Ref<HTMLDivElement>;
}) {
  const t = useTranslations('components.shop.shopCounter');
  const rail = useRef<HTMLUListElement>(null);

  // On narrow screens the cabinet scrolls sideways: keep the chosen compartment in view.
  useEffect(() => {
    const list = rail.current;
    const chosen = list?.querySelector<HTMLElement>('[aria-pressed="true"]')?.parentElement;
    if (!list || !chosen) return;
    const box = list.getBoundingClientRect();
    const item = chosen.getBoundingClientRect();
    if (item.left < box.left || item.right > box.right) list.scrollBy({ left: item.left - box.left });
  }, [active]);

  const compartment = (slug: string, name: string, note: string | null, index: number, picture: ReactNode) => {
    const isActive = active === slug;
    return (
      <li
        key={slug || 'all'}
        style={{ '--i': index } as CSSProperties}
        className={cn(
          styles.compartment,
          'min-w-[9.25rem] shrink-0 snap-start basis-[9.25rem] md:min-w-[10.5rem] lg:shrink lg:basis-0',
          'transition-[flex-grow] duration-500 ease-out motion-reduce:transition-none',
          slug ? 'lg:grow lg:hover:grow-[1.55]' : 'lg:grow-[0.7]',
        )}
      >
        <button
          type="button"
          onClick={() => onSelect(slug)}
          aria-pressed={isActive}
          className="group focus-visible:outline-gold flex h-full w-full flex-col text-left focus-visible:outline-3 focus-visible:-outline-offset-3"
        >
          <span className="bg-herb relative block h-[clamp(7rem,15vh,9rem)] w-full overflow-hidden md:h-[clamp(7.5rem,23vh,14.5rem)]">
            {/* Other compartments step back once a family is chosen. */}
            <span
              className={cn(
                'absolute inset-0 transition-[filter] duration-300',
                active && !isActive && 'brightness-[0.5] saturate-[0.65] group-hover:brightness-[0.9] group-hover:saturate-100',
              )}
            >
              {picture}
            </span>
            <span aria-hidden className="border-gold/60 absolute inset-1.5 border" />
          </span>
          <span
            className={cn(
              'flex min-h-[3.5rem] flex-1 flex-col justify-center px-3 py-2 transition-colors duration-300',
              isActive ? 'bg-gold text-herb-deep' : 'bg-paper text-herb-deep group-hover:bg-gold-soft',
            )}
          >
            <span className="font-serif text-[1.02rem] leading-tight md:text-[1.15rem]">{name}</span>
            {note && <span className="text-[12px] opacity-75">{note}</span>}
          </span>
        </button>
      </li>
    );
  };

  const promises = [
    { Icon: Truck, text: freeDeliveryThreshold > 0 ? t('freeDeliveryAbove', { paise: formatPaise(freeDeliveryThreshold) }) : t('freeDelivery') },
    { Icon: Wallet, text: t('payOnDelivery') },
    { Icon: Wheat, text: t('friedFreshInSmallBatches') },
  ];

  return (
    <div ref={ref} className="bg-herb-deep rounded-md p-1.5 shadow-[0_30px_50px_-30px_rgb(60_8_18/0.65)] md:p-2">
      <nav aria-label={t('categories')}>
        <ul ref={rail} className="no-scrollbar flex snap-x gap-1.5 overflow-x-auto md:gap-2">
          {compartment(
            '',
            t('allSnacks'),
            t('everyFamily'),
            0,
            <span aria-hidden className="text-gold absolute inset-0 flex items-center justify-center font-serif text-[3.5rem] md:text-[4.5rem]">
              {t('all')}</span>,
          )}
          {categories.map((c, i) =>
            compartment(
              c.slug,
              c.name,
              `${c.productCount} ${c.productCount === 1 ? 'snack' : 'snacks'}`,
              i + 1,
              c.image ? (
                <Image
                  src={c.image.url}
                  alt=""
                  fill
                  priority={i < 3}
                  sizes="(min-width: 1024px) 24vw, 180px"
                  className="object-cover"
                />
              ) : (
                <span aria-hidden className="text-gold absolute inset-0 flex items-center justify-center font-serif text-5xl">
                  {c.name.charAt(0)}
                </span>
              ),
            ),
          )}
        </ul>
      </nav>
      <ul className="text-paper flex flex-wrap justify-center gap-x-6 gap-y-1.5 px-2 pt-2.5 pb-1 text-[12.5px] md:justify-between md:px-4 md:pt-3.5 md:pb-1.5 md:text-[13.5px]">
        {promises.map(({ Icon, text }) => (
          <li key={text} className="flex items-center gap-2">
            <Icon className="text-gold size-4" strokeWidth={1.6} aria-hidden />
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}
