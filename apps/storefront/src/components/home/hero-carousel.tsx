'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { BannerDTO } from '@jan/shared';
import { HeroControls } from './hero-controls';
import { HeroSlide } from './hero-slide';
import { useReducedMotion } from './sections/hooks';

const INTERVAL_MS = 6500;

export function HeroCarousel({
  banners,
  decoration,
}: {
  banners: BannerDTO[];
  decoration?: ReactNode;
}) {
  const tl = useTranslations('components.home.heroCarousel');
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

  return (
    <section
      aria-roledescription="carousel"
      aria-label={tl('featured')}
      className="text-ink relative isolate bg-[radial-gradient(ellipse_at_22%_38%,#fdf6ec_0%,#f9ecdb_55%,#f4e3cd_100%)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {decoration}
      <div className="relative h-[740px] overflow-hidden sm:h-[900px] lg:h-[clamp(560px,42vw,640px)]">
        {banners.map((b, i) => (
          <HeroSlide
            key={b.id}
            banner={b}
            index={i}
            count={count}
            active={i === index}
            reducedMotion={reducedMotion}
          />
        ))}
      </div>

      {count > 1 && <HeroControls banners={banners} index={index} go={go} />}

      {/* Organic cream edge into the next section; the fill is the page cream so the two meet without a seam. */}
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-[-1px] z-[15] h-[48px] w-full sm:h-[65px] md:h-[90px] lg:h-[110px]"
      >
        <path
          className="fill-ivory"
          d="M0 76C135 91 265 116 430 116C610 116 750 91 910 79C1080 66 1270 62 1440 72L1440 120L0 120Z"
        />
      </svg>
    </section>
  );
}
