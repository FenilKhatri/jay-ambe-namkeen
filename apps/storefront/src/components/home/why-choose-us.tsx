import { Check } from 'lucide-react';
import type { HomeSectionDTO } from '@jan/shared';
import { ICONS } from './icons';
import { joinTitle, SectionHeading } from './section-heading';

type Section = Extract<HomeSectionDTO, { key: 'why_choose_us' }>;

/** The promises, as plain statements in a row. No cards: the words carry it. */
export function WhyChooseUsSection({ section }: { section: Section }) {
  const items = section.items.slice(0, 5);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="home-why" className="py-16 md:py-24">
      <div className="container-page">
        <SectionHeading
          id="home-why"
          title={joinTitle(section.title, section.accent)}
          subtitle={section.subtitle}
        />
        <ul
          className="mt-10 grid grid-cols-2 gap-x-5 gap-y-8 sm:gap-x-8 lg:mt-12 lg:grid-cols-[repeat(var(--n),minmax(0,1fr))]"
          style={{ ['--n' as string]: items.length }}
        >
          {items.map((item) => {
            const Icon = ICONS[item.icon ?? ''] ?? Check;
            return (
              <li key={item.title} className="border-line border-t pt-5">
                <Icon className="text-herb size-6" strokeWidth={1.7} aria-hidden />
                <h3 className="text-ink mt-4 text-[18px] leading-snug font-semibold tracking-[-0.01em] [font-stretch:100%]">
                  {item.title}
                </h3>
                {item.description && (
                  <p className="text-muted mt-1.5 text-[15px] leading-relaxed">
                    {item.description}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
