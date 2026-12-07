import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import { CREAM_PILL, Eyebrow } from './eyebrow';

/** Maroon panel sweeping over the photo, closed by a cream wave. */
export function AboutHero() {
  const t = useTranslations('components.about.aboutHero');
  return (
    <section className="relative isolate overflow-hidden bg-herb-deep text-paper">
      <Image
        src="/images/hero/hero-3.jpg"
        alt={t('brassBowlsOfSevBhakharwadi')}
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover object-[85%_center] max-md:opacity-45"
      />
      {/* Curved maroon panel over the left of the photo */}
      <svg aria-hidden viewBox="0 0 1000 600" preserveAspectRatio="none" className="absolute inset-y-0 left-0 -z-10 hidden h-full w-[62%] md:block">
        <path d="M0 0H760C640 120 700 300 560 420C440 520 220 520 0 600Z" fill="#5a0e1c" />
      </svg>

      <div className="container-page relative pt-16 pb-36 md:pt-24 md:pb-44">
        <Eyebrow tone="gold">{t('aboutUs')}</Eyebrow>
        <h1 className="mt-5 max-w-[34rem] text-[2.6rem] leading-[1.08] md:text-[3.6rem]">
          {t.rich('bringingTheTasteOfTradition', { em0: (c) => <em className="text-gold">{c}</em>, em1: (c) => <em>{c}</em> })}</h1>
        <p className="mt-6 max-w-[26rem] text-[16px] leading-relaxed text-paper/85">
          {t('weArePassionateAboutCreating')}</p>
        <a href="#our-story" className={`${CREAM_PILL} mt-8`}>
          {t('ourStory')} <ArrowRight className="size-4" />
        </a>
      </div>

      {/* Cream wave closing the hero */}
      <svg aria-hidden viewBox="0 0 1440 120" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-16 w-full md:h-24">
        <path d="M0 40C240 110 520 120 820 70C1080 28 1280 10 1440 30V120H0Z" className="fill-ivory" />
      </svg>
    </section>
  );
}
