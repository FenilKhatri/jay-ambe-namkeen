import type { HomeSectionDTO } from '@jan/shared';
import { joinTitle } from './section-heading';

type Section = Extract<HomeSectionDTO, { key: 'how_it_works' }>;

/** Ordering steps. Numbered because they are a sequence; kept to one compact row. */
export function HowItWorksSection({ section }: { section: Section }) {
  const steps = section.items.slice(0, 6);
  if (steps.length === 0) return null;
  return (
    <section aria-labelledby="home-how" className="pb-16 md:pb-24">
      <div className="container-page">
        <div className="border-line rounded-[24px] border px-6 py-8 md:px-10 md:py-10">
          <h2 id="home-how" className="text-ink text-[1.6rem] md:text-[1.9rem]">
            {joinTitle(section.title, section.accent)}
          </h2>
          <ol
            className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-[repeat(var(--n),minmax(0,1fr))] lg:gap-6"
            style={{ ['--n' as string]: steps.length }}
          >
            {steps.map((step, i) => (
              <li key={step.title} className="flex items-start gap-3">
                <span className="bg-gold text-ink inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[15px] font-semibold tabular-nums">
                  {i + 1}
                </span>
                <span>
                  <span className="text-ink block text-[16px] leading-snug font-semibold">
                    {step.title}
                  </span>
                  {step.description && (
                    <span className="text-muted block text-[14.5px] leading-snug">
                      {step.description}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
