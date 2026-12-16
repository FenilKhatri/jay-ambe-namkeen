import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import type { ImageDTO } from '@jan/shared';
import { ButtonLink } from '@/components/ui/button';
import { Eyebrow } from './eyebrow';

/**
 * Diamond lattice, in % of the 2:1 collage box. Side `s` is % of width; a rotated square's
 * diagonal is s·√2, so rows sit half a diagonal apart.
 */
const DIAMONDS = [
  { left: 6, top: 11, s: 22 },
  { left: 40, top: 11, s: 22 },
  { left: 74, top: 11, s: 22 },
  { left: 23, top: 45, s: 22 },
  { left: 57, top: 45, s: 22 },
  { left: 3, top: 58, s: 14 },
];

export function AboutValues({ photos }: { photos: ImageDTO[] }) {
  const t = useTranslations('components.about.aboutValues');
  return (
    <section className="relative isolate overflow-hidden">
      <Image src="/images/about/about-2.webp" alt="" fill sizes="100vw" className="-z-10 object-cover object-left opacity-70" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-ivory/75 lg:hidden" />
      <div className="container-page grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="max-w-[28rem]">
          <Eyebrow both>{t('ourValues')}</Eyebrow>
          <h2 className="mt-4 text-[2.2rem] leading-[1.12] text-herb-deep md:text-[2.75rem]">
            {t.rich('traditionQualityHappiness', { br0: () => <br /> })}</h2>
          <p className="mt-6 text-[16px] leading-[1.75] text-ink-soft">
            {t('weBelieveInKeepingOur')}</p>
          <ButtonLink href="#why-us" pill size="md" className="mt-8" iconRight={<ArrowRight className="size-4" />}>
            {t('ourValues')}</ButtonLink>
        </div>

        {photos.length > 0 && (
          <div aria-hidden className="relative aspect-[2/1] w-full">
            {DIAMONDS.slice(0, photos.length).map((d, i) => (
              <div
                key={i}
                className="absolute aspect-square rotate-45 overflow-hidden rounded-[18%] bg-cream shadow-[0_18px_36px_-18px_rgb(18_53_36/0.55)] ring-4 ring-paper md:ring-[6px]"
                style={{ left: `${d.left}%`, top: `${d.top}%`, width: `${d.s}%` }}
              >
                {/* Counter-rotate and scale by √2 so the photo fills the diamond. */}
                <Image src={photos[i]!.url} alt="" fill sizes="(min-width: 1024px) 14vw, 25vw" className="-rotate-45 scale-[1.42] object-cover" />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
