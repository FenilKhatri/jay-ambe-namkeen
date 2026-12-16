import Link from 'next/link';
import type { HomeSectionDTO } from '@jan/shared';
import { joinTitle } from './section-heading';

type Section = Extract<HomeSectionDTO, { key: 'cta' }>;

/** Haldi-yellow closing band. */
export function CtaSection({ section }: { section: Section }) {
  const title = joinTitle(section.title, section.accent);
  if (!title) return null;
  return (
    <section aria-labelledby="home-cta" className="pb-16 md:pb-24">
      <div className="container-page">
        <div className="bg-gold text-ink flex flex-col items-start gap-6 rounded-[28px] px-6 py-12 sm:px-10 md:flex-row md:items-end md:justify-between md:px-14 md:py-16">
          <div className="max-w-2xl">
            <h2
              id="home-cta"
              className="text-[clamp(2.2rem,4.6vw,3.8rem)] leading-[0.95] font-[680] [font-stretch:78%]"
            >
              {title}
            </h2>
            {section.subtitle && (
              <p className="text-ink/75 mt-4 max-w-lg text-[17px]">{section.subtitle}</p>
            )}
          </div>
          {section.ctaLabel && (
            <Link
              href={section.ctaHref || '/products'}
              className="bg-herb-deep text-paper hover:bg-ink inline-flex h-13 shrink-0 items-center rounded-[12px] px-7 text-[16px] font-semibold transition-colors"
            >
              {section.ctaLabel}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
