import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Ornament } from '@/components/layout/decor';
import { CREAM_PILL } from './eyebrow';

/** Rounded maroon banner: temple line art left, copy, bowl photo fading in from the right. */
export function AboutCta() {
  const t = useTranslations('components.about.aboutCta');
  return (
    <section className="container-page py-16 md:py-24">
      <div className="relative isolate overflow-hidden rounded-[24px] bg-herb-deep text-paper">
        <Image
          src="/images/hero/hero-2.jpg"
          alt=""
          fill
          sizes="(min-width: 1024px) 70vw, 100vw"
          className="-z-20 object-cover object-right max-md:opacity-30 [mask-image:linear-gradient(90deg,transparent_25%,black_60%)]"
        />
        <Ornament name="temple" className="absolute top-1/2 left-6 -z-10 hidden w-[150px] -translate-y-1/2 opacity-30 md:block" />
        <div className="relative px-7 py-12 md:py-14 md:pl-[200px]">
          <p className="text-[12.5px] font-semibold tracking-[0.3em] text-gold uppercase">{t('tasteTheTradition')}</p>
          <h2 className="mt-3 max-w-[22rem] text-[2rem] leading-[1.12] md:text-[2.5rem]">{t('bringingTraditionToYourHome')}</h2>
          <p className="mt-4 max-w-[24rem] text-[15px] leading-relaxed text-paper/85">
            {t('exploreOurDeliciousRangeOf')}</p>
          <Link href="/products" className={`${CREAM_PILL} mt-7`}>
            {t('shopNow')} <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
