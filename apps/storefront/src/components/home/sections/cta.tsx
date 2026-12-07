'use client';

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { cn } from '@/lib/cn';
import { type Section, sans } from './theme';
import { GoldDust } from './gold-dust';
import { GoldButton } from './buttons';
import { Kicker, Title } from './primitives';

/* ==========================================================================
 * 7. CALL TO ACTION: campaign photography inside a turning halo of gold
 * ========================================================================== */

export function CtaSection({ section }: { section: Section<'cta'> }) {
  const t = useTranslations('components.home.sections.cta');
  const image = section.image?.url ?? '/images/hero/hero-3.jpg';

  return (
    <section
      className={cn(
        sans.className,
        'relative isolate flex min-h-[660px] items-center overflow-hidden bg-[#1B050C] text-[#FFF6E4] lg:min-h-[780px]',
      )}
      aria-labelledby="home-cta-title"
    >
      <Image src={image} alt="" fill sizes="100vw" className="-z-30 object-cover object-center" />
      <div
        aria-hidden
        className="absolute inset-0 -z-20 bg-[linear-gradient(90deg,rgb(27_5_12/0.97)_0%,rgb(34_7_16/0.86)_42%,rgb(34_7_16/0.4)_100%)] max-lg:bg-[linear-gradient(0deg,rgb(27_5_12/0.92),rgb(34_7_16/0.68))]"
      />
      <GoldDust
        shape="ring"
        count={1400}
        className="absolute top-1/2 -right-[35%] -z-10 h-full w-[130%] -translate-y-1/2 opacity-30 lg:-right-[14%] lg:w-[66%] lg:opacity-100"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-4 border border-[#E3C27C]/35 md:inset-7"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-6 border border-[#E3C27C]/15 md:inset-10"
      />

      <div className="container-page relative w-full py-28">
        <div className="mx-auto max-w-3xl text-center lg:mx-0 lg:px-6 lg:text-left">
          <div className="flex justify-center lg:justify-start">
            <Kicker dark>{section.eyebrow || t('aLittleSomethingSpecial')}</Kicker>
          </div>
          <Title
            id="home-cta-title"
            title={section.title}
            accent={section.accent}
            dark
            size="text-[length:clamp(3.2rem,8vw,7.2rem)]"
          />
          {section.subtitle && (
            <p className="mx-auto mt-8 max-w-md text-[18px] leading-relaxed text-[#FFF6E4]/80 lg:mx-0">
              {section.subtitle}
            </p>
          )}
          {section.ctaLabel && section.ctaHref && (
            <div className="mt-11">
              <GoldButton href={section.ctaHref}>{section.ctaLabel}</GoldButton>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
