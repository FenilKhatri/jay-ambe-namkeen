'use client';

import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, Clock, Flame, Wallet } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import type { BannerDTO } from '@jan/shared';
import { joinTitle } from './section-heading';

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
  headline: 'Gujarati snacks,',
  accent: 'fried fresh',
  description: 'Small-batch wafers, bhakharwadi and namkeen from Himmatnagar.',
  image: { url: '/images/hero/hero-2.jpg', alt: 'Brass bowl heaped with Gujarati mixture' },
  mobileImage: null,
  ctaLabel: 'Shop all snacks',
  ctaHref: '/products',
  secondaryCtaLabel: null,
  secondaryCtaHref: null,
};

/**
 * Methi-green hero. The brand name in Gujarati, set huge in haldi yellow, runs along the
 * bottom edge behind the photograph: the one loud moment on the page. Banners come from
 * admin; with more than one, shoppers page through them by hand (no autoplay).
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
      className="bg-herb-deep text-paper relative isolate overflow-hidden"
    >
      {/* "Jay Ambe" in Gujarati: a supergraphic, cropped by the section's bottom edge. */}
      <p
        aria-hidden
        lang="gu"
        className="text-gold pointer-events-none absolute -bottom-[0.14em] left-1/2 -z-10 -translate-x-1/2 text-[clamp(6.5rem,22vw,20rem)] leading-[0.8] font-bold tracking-[-0.02em] whitespace-nowrap [font-stretch:78%] select-none"
      >
        જય અંબે
      </p>

      <div className="container-page grid items-center gap-10 pt-10 pb-[clamp(6.5rem,19vw,16rem)] md:pt-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16 lg:pt-14 lg:pb-[clamp(8rem,14vw,13rem)]">
        <div key={banner.id} className="animate-fade-in">
          <h1 className="max-w-[12ch] text-[clamp(3rem,7vw,6rem)] leading-[0.92] font-[680] tracking-[-0.035em] [font-stretch:78%]">
            {joinTitle(banner.headline, banner.accent)}
          </h1>
          <p className="text-paper/80 mt-6 max-w-md text-[17px] leading-relaxed md:text-[18px]">
            {banner.description}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={banner.ctaHref || '/products'}
              className="bg-gold text-ink inline-flex h-13 items-center rounded-[12px] px-7 text-[16px] font-semibold transition-[filter] hover:brightness-95"
            >
              {banner.ctaLabel || t('shopAllSnacks')}
            </Link>
            <Link
              href={banner.secondaryCtaHref || '/products?sort=popular'}
              className="border-paper/35 hover:border-paper inline-flex h-13 items-center rounded-[12px] border px-6 text-[16px] font-semibold transition-colors"
            >
              {banner.secondaryCtaLabel || t('seeBestSellers')}
            </Link>
          </div>
          <ul className="text-paper/75 mt-10 flex flex-col gap-2.5 text-[15px] sm:flex-row sm:flex-wrap sm:gap-x-6">
            {facts.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-2">
                <Icon className="text-gold size-4" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative lg:-mb-[clamp(3rem,7vw,7rem)]">
          <div className="bg-herb relative aspect-[4/3] overflow-hidden rounded-[24px] sm:aspect-[16/11] lg:aspect-[1/1]">
            <Image
              key={banner.id}
              src={banner.mobileImage?.url ?? banner.image.url}
              alt={banner.image.alt}
              fill
              priority={index === 0}
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="animate-fade-in object-cover object-[78%_center]"
            />
          </div>
          {slides.length > 1 && (
            <div className="bg-paper text-ink absolute right-4 bottom-4 flex items-center gap-1 rounded-full p-1 text-[14px] font-medium">
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label={t('previous')}
                className="hover:bg-cream inline-flex size-9 items-center justify-center rounded-full"
              >
                <ChevronLeft className="size-4" />
              </button>
              <span className="min-w-12 text-center tabular-nums" aria-live="polite">
                {t('slideOf', { current: index + 1, total: slides.length })}
              </span>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label={t('next')}
                className="hover:bg-cream inline-flex size-9 items-center justify-center rounded-full"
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
