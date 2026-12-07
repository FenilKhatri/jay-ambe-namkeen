import { useTranslations } from 'next-intl';
import { Leaf } from 'lucide-react';
import type { ContentItemDTO } from '@jan/shared';
import { ICONS } from '@/components/home/sections/theme';

/** Four trust cards; items come from the admin "Why choose us" homepage block. */
export function AboutWhy({ items }: { items: ContentItemDTO[] }) {
  const t = useTranslations('components.about.aboutWhy');
  if (!items.length) return null;
  return (
    <section id="why-us" className="container-page scroll-mt-24 py-14 md:py-20">
      <p className="text-center text-[13px] font-semibold tracking-[0.22em] text-herb uppercase">{t('whyChooseUs')}</p>
      <h2 className="mt-3 text-center text-[2.1rem] leading-tight text-herb-deep md:text-[2.6rem]">{t('theTasteYouTrust')}</h2>
      <ul className="mt-10 grid grid-cols-2 gap-4 md:gap-5 lg:grid-cols-4">
        {items.slice(0, 4).map((item) => {
          const Icon = ICONS[item.icon] ?? Leaf;
          return (
            <li key={item.title} className="flex flex-col items-center rounded-2xl bg-cream/70 px-4 py-7 text-center shadow-[0_14px_30px_-24px_rgb(90_14_28/0.5)] ring-1 ring-line">
              <Icon aria-hidden className="size-10 text-herb" strokeWidth={1.6} />
              <h3 className="mt-4 font-sans text-[16px] font-semibold text-herb-deep">{item.title}</h3>
              {item.description && <p className="mt-1 text-[13.5px] text-ink-soft">{item.description}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
