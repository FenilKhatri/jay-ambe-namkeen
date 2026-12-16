'use client';

import { useTranslations } from 'next-intl';
import { ArrowRight, ChevronLeft, ChevronRight, Clock, Flame, Wallet } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import type { BannerDTO } from '@jan/shared';
import { cn } from '@/lib/cn';

type HeroBanner = Pick<
  BannerDTO,
  | 'id'
  | 'headline'
  | 'accent'
  | 'description'
  | 'image'
  | 'mobileImage'
  | 'ctaLabel'
  | 'ctaHref'
  | 'secondaryCtaLabel'
  | 'secondaryCtaHref'
>;

/** Shown only when admin has no active banners. */
const FALLBACK: HeroBanner = {
  id: 'fallback',
  headline: 'Tradition in',
  accent: 'every bite',
  description: 'Small-batch wafers, bhakharwadi and namkeen, fried fresh in Himmatnagar.',
  image: { url: '/images/hero/hero-2.jpg', alt: 'Brass bowl heaped with Gujarati mixture' },
  mobileImage: null,
  ctaLabel: 'Shop all snacks',
  ctaHref: '/products',
  secondaryCtaLabel: null,
  secondaryCtaHref: null,
};

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Full-bleed, full-height photograph with the header laid over it. The words sit on a dark
 * wash on the left (at the bottom on phones) so any banner photo from admin stays readable.
 * One orchestrated moment on load: the photo settles from a slow zoom while the words rise.
 * With several banners, shoppers page through them by hand; nothing moves on its own.
 */
export function HomeHero({
  banners,
  deliveryText,
}: {
  banners: BannerDTO[];
  deliveryText: string | null;
}) {
  const t = useTranslations('components.home.homeHero');
  const slides: HeroBanner[] = banners.length ? banners : [FALLBACK];
  const [index, setIndex] = useState(0);
  const banner = slides[index] ?? slides[0]!;
  const go = (step: number) => setIndex((i) => (i + step + slides.length) % slides.length);
  const facts = [
    { Icon: Flame, text: t('friedFresh') },
    ...(deliveryText ? [{ Icon: Clock, text: deliveryText }] : []),
    { Icon: Wallet, text: t('payByUpiOrCash') },
  ];

  return (
    <section
      aria-roledescription={slides.length > 1 ? 'carousel' : undefined}
      aria-label={t('featured')}
      className="bg-herb-deep text-paper relative isolate -mt-[100px] flex h-[100svh] max-h-[1000px] min-h-[620px] flex-col overflow-hidden md:-mt-[108px]"
    >
      {slides.map((slide, i) => (
        <div
          key={slide.id}
          aria-hidden={i !== index}
          className={cn(
            'absolute inset-0 -z-20 transition-opacity duration-1000 ease-out',
            i === index ? 'opacity-100' : 'opacity-0',
          )}
        >
          <Image
            src={slide.image.url}
            alt={i === index ? slide.image.alt : ''}
            fill
            priority={i === 0}
            quality={85}
            sizes="100vw"
            className={cn(
              'object-cover object-[72%_center]',
              slide.mobileImage && 'hidden md:block',
              i === index && 'animate-hero-settle',
            )}
          />
          {slide.mobileImage && (
            <Image
              src={slide.mobileImage.url}
              alt=""
              fill
              priority={i === 0}
              quality={85}
              sizes="100vw"
              className={cn('object-cover md:hidden', i === index && 'animate-hero-settle')}
            />
          )}
        </div>
      ))}
      {/* Washes in the brand's darkest green: left for the words, top for the header, bottom for the facts. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgb(10_26_18/0.92)_0%,rgb(10_26_18/0.55)_42%,rgb(10_26_18/0.15)_70%)] md:bg-[linear-gradient(90deg,rgb(10_26_18/0.9)_0%,rgb(10_26_18/0.62)_36%,rgb(10_26_18/0.08)_68%)]"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 h-56 bg-[linear-gradient(180deg,rgb(10_26_18/0.7),transparent)]"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 -z-10 hidden h-48 bg-[linear-gradient(0deg,rgb(10_26_18/0.7),transparent)] md:block"
      />

      <div className="container-page flex flex-1 flex-col justify-end pt-[100px] pb-10 md:justify-center md:pt-[108px] md:pb-0">
        <div key={banner.id} className="max-w-[40rem]">
          <p className="animate-fade-up text-gold flex items-center gap-3 text-[12px] font-semibold tracking-[0.28em] uppercase">
            <span aria-hidden className="bg-gold h-px w-8" />
            {t('madeInHimmatnagar')}
          </p>
          <h1 className="animate-fade-up mt-5 text-[clamp(3.3rem,8.2vw,7.8rem)] leading-[0.9] tracking-[-0.025em] [animation-delay:120ms] md:mt-7">
            <span className="block">{banner.headline}</span>
            {banner.accent && <em className="block text-[#F4CC6C]">{banner.accent}</em>}
          </h1>
          <p className="animate-fade-up text-paper/80 mt-6 max-w-md text-[17px] leading-relaxed [animation-delay:240ms] md:mt-8 md:text-[18px]">
            {banner.description}
          </p>
          <div className="animate-fade-up mt-8 flex flex-wrap items-center gap-x-8 gap-y-4 [animation-delay:360ms] md:mt-10">
            <Link
              href={banner.ctaHref || '/products'}
              className="group bg-gold text-ink inline-flex h-14 items-center gap-4 rounded-full pr-2 pl-7 text-[16px] font-semibold transition-[filter] hover:brightness-105"
            >
              {banner.ctaLabel || t('shopAllSnacks')}
              <span className="bg-ink text-paper inline-flex size-10 items-center justify-center rounded-full transition-transform duration-300 group-hover:translate-x-0.5">
                <ArrowRight className="size-[18px]" aria-hidden />
              </span>
            </Link>
            <Link
              href={banner.secondaryCtaHref || '/products?sort=popular'}
              className="decoration-paper/40 hover:decoration-gold text-[16px] font-medium underline decoration-1 underline-offset-[10px] transition-colors"
            >
              {banner.secondaryCtaLabel || t('seeBestSellers')}
            </Link>
          </div>
        </div>
      </div>

      <div className="border-paper/15 relative border-t">
        <div className="container-page flex min-h-[72px] items-center justify-between gap-6 py-4 pr-20 md:py-5 md:pr-24">
          <ul className="text-paper/75 hidden flex-wrap gap-x-7 gap-y-2 text-[14px] sm:flex">
            {facts.map(({ Icon, text }, i) => (
              <li key={text} className={cn('flex items-center gap-2', i > 1 && 'max-lg:hidden')}>
                <Icon className="text-gold size-4" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
          {slides.length > 1 && (
            <div className="flex shrink-0 items-center gap-4 text-[14px] tabular-nums">
              <span aria-live="polite" className="text-paper/70 hidden items-center gap-3 sm:flex">
                <span className="text-paper">{pad(index + 1)}</span>
                <span aria-hidden className="bg-paper/25 relative h-px w-16">
                  <span
                    className="bg-gold absolute inset-y-0 left-0 transition-[width] duration-500"
                    style={{ width: `${((index + 1) / slides.length) * 100}%` }}
                  />
                </span>
                <span>{pad(slides.length)}</span>
                <span className="sr-only">
                  {t('slideOf', { current: index + 1, total: slides.length })}
                </span>
              </span>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label={t('previous')}
                className="border-paper/30 hover:border-paper hover:bg-paper hover:text-ink inline-flex size-10 items-center justify-center rounded-full border transition-colors"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label={t('next')}
                className="border-paper/30 hover:border-paper hover:bg-paper hover:text-ink inline-flex size-10 items-center justify-center rounded-full border transition-colors"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
