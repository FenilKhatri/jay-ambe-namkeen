'use client';

import { useTranslations } from 'next-intl';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Fragment } from 'react';
import { cn } from '@/lib/cn';

/** Numbered slide picker plus previous/next arrows. */
export function HeroControls({
  banners,
  index,
  go,
}: {
  banners: { id: string }[];
  index: number;
  go: (next: number) => void;
}) {
  const t = useTranslations('components.home.heroControls');
  const count = banners.length;
  return (
    <div className="relative z-20 mt-10 flex items-center gap-1.5">
      {banners.map((b, i) => (
        <Fragment key={b.id}>
          {i > 0 && <span aria-hidden className="bg-gold/70 size-1 rounded-full" />}
          <button
            type="button"
            onClick={() => go(i)}
            aria-label={t('showSlideOf', { value: i + 1, count })}
            aria-current={i === index ? 'true' : undefined}
            className={cn(
              'inline-flex size-8 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums transition-colors',
              i === index ? 'bg-gold text-[#3A0A14]' : 'text-paper/70 hover:text-gold',
            )}
          >
            {String(i + 1).padStart(2, '0')}
          </button>
        </Fragment>
      ))}
      <span aria-hidden className="bg-gold/50 mx-2 h-px w-6" />
      <button
        type="button"
        onClick={() => go(index - 1)}
        aria-label={t('previousSlide')}
        className="border-gold/50 text-paper hover:border-gold hover:bg-gold hover:text-[#3A0A14] inline-flex size-8 items-center justify-center rounded-full border transition-colors"
      >
        <ArrowLeft className="size-3.5" />
      </button>
      <button
        type="button"
        onClick={() => go(index + 1)}
        aria-label={t('nextSlide')}
        className="border-gold/50 text-paper hover:border-gold hover:bg-gold hover:text-[#3A0A14] inline-flex size-8 items-center justify-center rounded-full border transition-colors"
      >
        <ArrowRight className="size-3.5" />
      </button>
    </div>
  );
}
