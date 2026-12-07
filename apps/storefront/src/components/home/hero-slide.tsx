import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { BannerDTO } from '@jan/shared';
import { cn } from '@/lib/cn';

/**
 * "Tradition in" + "Every Bite" renders as "Tradition / in Every Bite": a short trailing
 * connector word moves down to join the maroon accent phrase, as in the design.
 */
function HeroHeadline({ headline, accent }: { headline: string; accent: string | null }) {
  if (!accent) return <>{headline}</>;
  const words = headline.trim().split(/\s+/);
  const last = words.at(-1) ?? '';
  const carry = words.length > 1 && last.length <= 2 ? last : null;
  const first = carry ? words.slice(0, -1).join(' ') : headline;
  return (
    <>
      {first}
      <br />
      {carry && <>{carry} </>}
      <em className="text-herb font-semibold">{accent}</em>
    </>
  );
}

export function HeroSlide({
  banner: b,
  index: i,
  count,
  active,
  reducedMotion,
}: {
  banner: BannerDTO;
  index: number;
  count: number;
  active: boolean;
  reducedMotion: boolean;
}) {
  const t = useTranslations('components.home.heroSlide');
  return (
    <div
      role="group"
      aria-roledescription="slide"
      aria-label={t('of', { value: i + 1, count })}
      aria-hidden={!active}
      inert={!active}
      className={cn(
        'absolute inset-0 transition-opacity duration-[1100ms] ease-out',
        active ? 'z-10 opacity-100' : 'z-0 opacity-0',
      )}
    >
      {/* Photograph: full-bleed behind the copy on desktop (its cream left side carries the text), top of the screen below lg. */}
      <div className="absolute inset-x-0 top-0 h-[300px] overflow-hidden rounded-b-[50%_48px] sm:h-[400px] sm:rounded-b-[50%_72px] lg:inset-0 lg:h-auto lg:rounded-none">
        <Image
          src={b.image.url}
          alt={b.image.alt}
          fill
          priority={i === 0}
          sizes="100vw"
          className={cn(
            'object-cover object-[80%_center] transition-transform duration-[7000ms] ease-out lg:object-[right_62%]',
            active && !reducedMotion ? 'scale-[1.04]' : 'scale-100',
            b.mobileImage && 'hidden lg:block',
          )}
        />
        {b.mobileImage && (
          <Image
            src={b.mobileImage.url}
            alt={b.mobileImage.alt}
            fill
            priority={i === 0}
            sizes="100vw"
            className="object-cover lg:hidden"
          />
        )}
      </div>

      <div className="container-page relative flex h-full flex-col justify-start pt-[328px] sm:pt-[438px] lg:justify-center lg:pt-0 lg:pb-[140px]">
        <div className={cn('max-w-[34rem] lg:max-w-[36rem]', active && 'animate-fade-up')}>
          {b.eyebrow && (
            <p className="text-gold-deep mb-5 flex items-center gap-3 text-[12px] font-semibold tracking-[0.22em] uppercase lg:text-[13px]">
              <span aria-hidden className="bg-gold h-px w-9" /> {b.eyebrow}{' '}
              <span aria-hidden className="bg-gold h-px w-9" />
            </p>
          )}
          <h1 className="text-ink text-[2.7rem] leading-[1.06] tracking-[-0.015em] sm:text-[3.5rem] lg:text-[4.1rem] xl:text-[4.6rem]">
            <HeroHeadline headline={b.headline} accent={b.accent} />
          </h1>
          {b.description && (
            <p className="text-ink-soft mt-5 max-w-[24rem] text-[16px] leading-[1.6] sm:text-[17px] lg:mt-6 xl:text-[18px]">
              {b.description}
            </p>
          )}
          <div className="mt-7 flex flex-wrap items-center gap-3 lg:mt-8">
            <Link
              href={b.ctaHref}
              className="bg-herb text-paper hover:bg-herb-deep inline-flex h-[52px] items-center gap-2.5 rounded-full px-8 text-[15px] font-semibold shadow-[0_14px_28px_-14px_rgb(90_14_28/0.85)] transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_32px_-14px_rgb(90_14_28/0.9)]"
            >
              {b.ctaLabel} <ArrowRight className="size-4" />
            </Link>
            {b.secondaryCtaLabel && b.secondaryCtaHref && (
              <Link
                href={b.secondaryCtaHref}
                className="border-herb/35 text-herb hover:border-herb hover:bg-herb hover:text-paper inline-flex h-[52px] items-center rounded-full border px-7 text-[15px] font-medium transition-colors"
              >
                {b.secondaryCtaLabel}
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
