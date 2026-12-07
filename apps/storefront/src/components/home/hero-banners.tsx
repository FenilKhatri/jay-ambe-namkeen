'use client';

import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import type { BannerDTO } from '@jan/shared';
import { cn } from '@/lib/cn';
import { HeroControls } from './hero-controls';
import { useReducedMotion } from './sections/hooks';

const INTERVAL_MS = 6500;

export type HeroBanner = Pick<
  BannerDTO,
  'id' | 'eyebrow' | 'headline' | 'accent' | 'description' | 'image' | 'ctaLabel' | 'ctaHref'
>;

/** Maroon hero copy and photo, cross-fading through the admin banners with a numbered picker. */
export function HeroBanners({ banners, ctaClassName }: { banners: HeroBanner[]; ctaClassName: string }) {
  const tl = useTranslations('components.home.heroBanners');
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion = useReducedMotion();
  const count = banners.length;
  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  useEffect(() => {
    if (count < 2 || paused || reducedMotion) return;
    const t = window.setTimeout(() => go(index + 1), INTERVAL_MS);
    return () => window.clearTimeout(t);
  }, [count, go, index, paused, reducedMotion]);

  const b = banners[index];

  return (
    <div
      aria-roledescription={tl('carousel')}
      aria-label={tl('featured')}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Positioned against the hero (the copy column is static), so the photo fills it edge to edge. */}
      <div className="absolute inset-0 -z-20">
        {banners.map((s, i) => (
          <Image
            key={s.id}
            src={s.image.url}
            alt={i === index ? s.image.alt : ''}
            fill
            priority={i === 0}
            sizes="100vw"
            className={cn(
              'object-cover object-[78%_center] transition-opacity duration-[1100ms] ease-out',
              i === index ? 'opacity-100 max-md:opacity-50' : 'opacity-0',
            )}
          />
        ))}
      </div>

      <div key={b.id} aria-live="polite" className="animate-fade-up">
        {b.eyebrow && (
          <p className="text-gold-soft flex items-center gap-3 text-[15px]">
            <span aria-hidden className="bg-gold h-px w-8" />
            {b.eyebrow}
            <span aria-hidden className="bg-gold h-px w-8" />
          </p>
        )}
        <h1 className="mt-5 max-w-[36rem] text-[2.9rem] leading-[1.1] md:text-[4rem]">
          {b.headline}
          {b.accent && (
            <>
              <br />
              <em className="text-gold">{b.accent}</em>
            </>
          )}
        </h1>
        {b.description && (
          <p className="text-paper/85 mt-6 max-w-[24rem] text-[16px] leading-relaxed md:text-[17px]">
            {b.description}
          </p>
        )}
        <Link href={b.ctaHref} className={`${ctaClassName} mt-9`}>
          {b.ctaLabel} <ArrowRight className="size-4" />
        </Link>
      </div>

      {count > 1 && <HeroControls banners={banners} index={index} go={go} />}
    </div>
  );
}
