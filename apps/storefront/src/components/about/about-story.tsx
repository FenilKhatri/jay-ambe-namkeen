import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import { ButtonLink } from '@/components/ui/button';
import { Eyebrow } from './eyebrow';

/** Photo with a swept corner on the left, story copy over the temple backdrop on the right. */
export function AboutStory({ description }: { description: string }) {
  const t = useTranslations('components.about.aboutStory');
  return (
    <section id="our-story" className="relative isolate scroll-mt-24 overflow-hidden">
      <Image src="/images/about/our-story.webp" alt="" fill sizes="100vw" className="-z-10 object-cover object-right" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,transparent_35%,rgb(255_255_255/0.82)_60%,rgb(255_255_255/0.55))]" />
      <div className="container-page grid items-center gap-12 py-16 md:py-24 lg:grid-cols-2 lg:gap-16">
        <div className="relative">
          <div className="relative aspect-[3/2] overflow-hidden rounded-[28px] rounded-tl-[140px] shadow-[0_30px_60px_-30px_rgb(18_53_36/0.55)] ring-8 ring-paper/70">
            <Image
              src="/images/hero/hero-1.jpg"
              alt={t('brassBowlOfGujaratiMixture')}
              fill
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-cover object-[72%_center]"
            />
          </div>
          <Image src="/images/decor/mock-leaf-green.png" alt="" width={72} height={72} className="absolute -bottom-6 -left-6 w-14 -rotate-12 md:w-[72px]" />
        </div>

        <div className="max-w-[32rem]">
          <Eyebrow both>{t('ourStory')}</Eyebrow>
          <h2 className="mt-4 text-[2.2rem] leading-[1.12] text-herb-deep md:text-[2.75rem]">
            {t.rich('aLegacyOfTasteA', { br0: () => <br />, em1: (c) => <em>{c}</em> })}</h2>
          <p className="mt-6 text-[16px] leading-[1.75] text-ink-soft">{description}</p>
          <ButtonLink href="/products" pill size="md" className="mt-8" iconRight={<ArrowRight className="size-4" />}>
            {t('knowMore')}</ButtonLink>
        </div>
      </div>
    </section>
  );
}
