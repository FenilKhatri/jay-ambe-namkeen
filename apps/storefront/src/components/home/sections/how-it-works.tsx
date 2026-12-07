'use client';

import { useTranslations } from 'next-intl';
import { Leaf } from 'lucide-react';
import Image from 'next/image';
import { type CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import { BRASS_RING, ICONS, PROCESS_PHOTOS, type Section, display, sans, splitAccent } from './theme';
import { tilt, useInView } from './hooks';
import { LineButton } from './buttons';
import { Kicker, Title } from './primitives';

/* ==========================================================================
 * 5. HOW IT WORKS: a gallery of steps joined by a golden thread
 * ========================================================================== */

/** A smooth wave through the number seals, matching the staggered columns. */
function threadPath(count: number) {
  const point = (i: number) => ({ x: ((i + 0.5) * 1000) / count, y: i % 2 ? 100 : 0 });
  let path = `M ${point(0).x} ${point(0).y}`;
  for (let i = 1; i < count; i++) {
    const from = point(i - 1);
    const to = point(i);
    const middle = (from.x + to.x) / 2;
    path += ` C ${middle} ${from.y}, ${middle} ${to.y}, ${to.x} ${to.y}`;
  }
  return path;
}

export function HowItWorksSection({ section }: { section: Section<'how_it_works'> }) {
  const t = useTranslations('components.home.sections.howItWorks');
  const heading = splitAccent(section.title, section.accent);
  const count = section.items.length;
  const [ref, , seen] = useInView<HTMLDivElement>(0.2);

  return (
    <section
      className={cn(sans.className, 'relative isolate overflow-hidden bg-[#FDF9F3] py-20 md:py-32')}
      aria-labelledby="how-it-works-title"
    >
      {/* Silk folds in two corners, kept faint so the ground stays calm. */}
      {['-top-10 -left-24', '-right-24 -bottom-16 rotate-180'].map((place) => (
        <div
          key={place}
          aria-hidden
          className={cn(
            'absolute -z-10 h-[460px] w-[720px] opacity-45 [mask-image:radial-gradient(ellipse_at_top_left,#000_15%,transparent_68%)]',
            place,
          )}
        >
          <Image
            src="/images/process/silk.jpg"
            alt=""
            fill
            sizes="720px"
            className="object-cover"
          />
        </div>
      ))}

      <div className="container-page">
        <header className="grid gap-8 lg:grid-cols-[2fr_1fr] lg:items-end lg:gap-16">
          <div>
            <Kicker>{section.eyebrow || t('theProcess')}</Kicker>
            <Title
              id="how-it-works-title"
              // Non-breaking hyphen keeps "5-Step" on one line.
              title={heading.title.replace(/-/g, '‑')}
              accent={heading.accent}
              stacked
              size="text-[length:clamp(3rem,7vw,6.2rem)]"
            />
          </div>
          <div className="lg:pb-3">
            <p className="mb-8 max-w-md text-[18px] leading-relaxed text-[#6A5552]">
              {section.subtitle || t('fromBrowsingToYourDoorstep')}
            </p>
            <LineButton href="/products">{t('browseProducts')}</LineButton>
          </div>
        </header>

        <div ref={ref} className="relative mt-16 md:mt-24">
          {/* Phone: a vertical thread */}
          <span
            aria-hidden
            className="absolute top-12 bottom-12 left-[56px] w-px bg-[#C8A15A]/60 sm:hidden"
          />
          {/* Desktop: a wave that draws itself */}
          {count > 1 && (
            <div
              aria-hidden
              className="absolute inset-x-0 top-[272px] hidden h-14 transition-[clip-path] duration-[2200ms] ease-in-out motion-reduce:transition-none lg:block"
              style={{
                clipPath: seen ? 'inset(-8px 0% -8px 0)' : 'inset(-8px 100% -8px 0)',
              }}
            >
              <svg
                viewBox="0 0 1000 100"
                preserveAspectRatio="none"
                className="size-full overflow-visible"
              >
                <path
                  d={threadPath(count)}
                  fill="none"
                  stroke="#B98F42"
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </div>
          )}

          <ol
            className="relative grid gap-y-9 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-16 md:grid-cols-3 lg:grid-cols-[repeat(var(--steps),minmax(0,1fr))]"
            style={{ '--steps': count } as CSSProperties}
          >
            {section.items.map((item, i) => {
              const photo = PROCESS_PHOTOS[item.icon];
              const Icon = ICONS[item.icon] ?? Leaf;
              return (
                <li
                  key={item.title}
                  className="group flex items-center gap-6 text-left sm:flex-col sm:gap-0 sm:text-center lg:even:pt-14"
                >
                  <div
                    {...tilt(26)}
                    className="relative w-20 shrink-0 [perspective:700px] sm:w-full sm:max-w-[200px]"
                  >
                    <div className="relative [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] [transform-style:preserve-3d] transition-transform duration-300 ease-out motion-reduce:[transform:none]">
                      <span className="block rounded-t-full border border-[#C8A15A]/70 bg-[#FDF9F3] p-1.5 shadow-[0_34px_44px_-30px_rgb(70_20_30/0.6)]">
                        <span className="relative isolate block h-24 overflow-hidden rounded-t-full bg-[#EFE3D0] sm:h-[258px]">
                          {photo ? (
                            <Image
                              src={photo.src}
                              alt=""
                              fill
                              sizes="(min-width: 640px) 200px, 80px"
                              className={cn(
                                'object-cover transition-transform duration-700 ease-out group-hover:scale-[1.08] motion-reduce:transition-none',
                                photo.position,
                                !photo.natural && 'mix-blend-multiply',
                              )}
                            />
                          ) : (
                            <Icon
                              aria-hidden
                              className="absolute inset-0 m-auto size-12 text-[#8C6A2F]"
                              strokeWidth={1.1}
                            />
                          )}
                        </span>
                      </span>
                      <span
                        aria-hidden
                        className={cn(
                          'absolute bottom-0 left-1/2 block size-12 -translate-x-1/2 translate-y-1/2 [transform:translateZ(45px)] rounded-full p-[2px] shadow-[0_10px_18px_-8px_rgb(60_20_10/0.6)]',
                          BRASS_RING,
                        )}
                      >
                        <span
                          className={cn(
                            display.className,
                            'grid size-full place-items-center rounded-full bg-[#4B0C1C] text-[20px] text-[#F9E8B6]',
                          )}
                        >
                          {i + 1}
                        </span>
                      </span>
                    </div>
                  </div>
                  <div className="sm:mt-12">
                    <h3
                      className={cn(
                        display.className,
                        'text-[24px] leading-tight font-medium text-balance text-[#2D0A13] lg:text-[26px]',
                      )}
                    >
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="mt-3 max-w-[15rem] text-[15.5px] leading-relaxed text-[#6A5552] sm:mx-auto">
                        {item.description}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
