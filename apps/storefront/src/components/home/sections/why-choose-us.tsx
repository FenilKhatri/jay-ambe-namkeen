'use client';

import { useTranslations } from 'next-intl';
import { Leaf } from 'lucide-react';
import { type CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import { BRASS_RING, EASE, ICONS, type Section, display, sans } from './theme';
import { useInView } from './hooks';

/* ==========================================================================
 * 4. WHY CHOOSE US: four brass medallions that turn to face you
 * ========================================================================== */

export function WhyChooseUsSection({ section }: { section: Section<'why_choose_us'> }) {
  const t = useTranslations('components.home.sections.whyChooseUs');
  const items = section.items.slice(0, 4);
  const [ref, , seen] = useInView<HTMLUListElement>(0.35);

  return (
    <section
      className={cn(sans.className, 'relative bg-[#F1E4CC] py-16 md:py-24')}
      aria-label={section.title ?? t('whyChooseUs')}
    >
      <div className="container-page">
        {section.title && (
          <h2
            className={cn(
              display.className,
              'mb-12 text-center text-[length:clamp(2rem,3.6vw,3rem)] leading-tight font-medium text-balance text-[#2D0A13] md:mb-16',
            )}
          >
            {section.title}
          </h2>
        )}
        <ul
          ref={ref}
          className="grid grid-cols-2 gap-y-12 lg:grid-cols-[repeat(var(--promises),minmax(0,1fr))]"
          style={{ '--promises': items.length } as CSSProperties}
        >
          {items.map((item, i) => {
            const Icon = ICONS[item.icon] ?? Leaf;
            return (
              <li
                key={item.title}
                className={cn(
                  'group flex flex-col items-center px-3 text-center [perspective:900px]',
                  i > 0 && 'lg:border-l lg:border-[#9A7434]/30',
                  i % 2 === 1 && 'max-lg:border-l max-lg:border-[#9A7434]/30',
                )}
              >
                <span
                  className={cn(
                    'block [transform-style:preserve-3d] transition-transform duration-[1400ms] motion-reduce:transition-none',
                    EASE,
                  )}
                  style={{
                    transform: seen ? 'rotateY(0deg)' : 'rotateY(-180deg)',
                    transitionDelay: `${i * 140}ms`,
                  }}
                >
                  <span
                    className={cn(
                      'block size-28 rounded-full p-1 shadow-[0_26px_32px_-18px_rgb(60_30_5/0.55)] transition-transform duration-[1100ms] group-hover:[transform:rotateY(360deg)] motion-reduce:transition-none md:size-32',
                      EASE,
                      BRASS_RING,
                    )}
                  >
                    <span className="relative grid size-full place-items-center rounded-full bg-[radial-gradient(circle_at_32%_24%,#8E2641,#3A0714_72%)]">
                      <span
                        aria-hidden
                        className="absolute inset-2 rounded-full border-2 border-dotted border-[#E3C27C]/55"
                      />
                      <Icon className="size-11 text-[#F6E2AC]" strokeWidth={1.1} aria-hidden />
                    </span>
                  </span>
                </span>
                <span
                  className={cn(
                    display.className,
                    'mt-7 max-w-[13rem] text-[19px] leading-snug font-medium text-[#2D0A13] md:text-[22px]',
                  )}
                >
                  {item.title}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
