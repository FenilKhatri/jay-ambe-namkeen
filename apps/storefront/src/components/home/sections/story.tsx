import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { GOLD_PILL } from '../home-hero';

/* ==========================================================================
 * 3. STORY: temple and brass bowls on the left, a maroon velvet panel sweeping in from the right
 * ========================================================================== */

export function StorySection({ description }: { description: string }) {
  const t = useTranslations('components.home.sections.story');
  return (
    <section className="bg-ivory py-12 md:py-16" aria-labelledby="home-story-title">
      <div className="container-page">
        <div className="relative isolate grid overflow-hidden rounded-[28px] bg-[#F3E3C8] lg:min-h-[420px] lg:grid-cols-2">
          {/* Temple, bowls and drape: the right-hand crop of the about backdrop */}
          <div className="relative min-h-[260px] lg:min-h-0">
            <Image
              src="/images/about/about-2.png"
              alt={t('brassBowlOfNamkeenBefore')}
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover object-[96%_center]"
            />
          </div>

          {/* Maroon panel with a wavy leading edge that overlaps the photo */}
          <div className="text-paper relative z-10">
            <svg
              aria-hidden
              viewBox="0 0 200 400"
              preserveAspectRatio="none"
              className="absolute inset-y-0 -left-[12%] -z-10 hidden h-full w-[24%] lg:block"
            >
              <path d="M200 0H120C60 60 150 130 70 210C10 270 60 340 0 400H200Z" fill="#5A0E1C" />
            </svg>
            <div className="absolute inset-0 -z-10 bg-[#5A0E1C] bg-[radial-gradient(ellipse_at_75%_25%,#7A1A2C,transparent_60%)]" />
            <div className="px-7 py-12 md:px-12 lg:py-16 lg:pr-14 lg:pl-6">
              <p className="text-gold-soft flex items-center gap-3 text-[15px]">
                <span aria-hidden className="bg-gold h-px w-7" />
                {t('ourStory')}<span aria-hidden className="bg-gold h-px w-7" />
              </p>
              <h2
                id="home-story-title"
                className="mt-4 text-[2.2rem] leading-[1.15] md:text-[2.8rem]"
              >
                {t.rich('aLegacyOfTasteA', { br0: () => <br />, em1: (c) => <em className="text-gold">{c}</em> })}</h2>
              <p className="text-paper/85 mt-6 max-w-[28rem] text-[16px] leading-[1.8]">
                {description}
              </p>
              <Link href="/about" className={`${GOLD_PILL} mt-8`}>
                {t('knowMore')} <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
