'use client';

import { useTranslations } from 'next-intl';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { FOCUS, JALI, type Section, sans } from './theme';
import { useReducedMotion, useSwipe } from './hooks';
import { RoundButton } from './buttons';
import { Kicker, Title } from './primitives';
import { ReviewLetter } from './review-letter';

/* ==========================================================================
 * 6. REVIEWS: a 3D deck of letters from customers
 * ========================================================================== */

export function ReviewsSection({ section }: { section: Section<'reviews'> }) {
  const t = useTranslations('components.home.sections.reviews');
  const reviews = section.reviews;
  const total = reviews.length;

  const [active, setActive] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const still = useReducedMotion();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const current = total ? active % total : 0;

  const show = (next: number) => {
    if (next === current) return;
    window.clearTimeout(timer.current);
    setLeaving(still ? null : current);
    setActive(next);
    timer.current = window.setTimeout(() => setLeaving(null), 420);
  };
  const step = (direction: 1 | -1) => {
    if (total > 1) show((current + direction + total) % total);
  };
  const swipe = useSwipe(step);

  if (total === 0) return null;

  return (
    <section
      className={cn(
        sans.className,
        'relative isolate overflow-hidden bg-[#220710] py-20 text-[#FFF6E4] md:py-32',
      )}
      aria-labelledby="reviews-title"
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_65%_75%_at_75%_50%,#6C142B_0%,#220710_72%)]"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 [mask-image:linear-gradient(270deg,transparent_35%,#000)] opacity-[0.08]"
        style={{ backgroundImage: JALI }}
      />

      <div className="container-page grid items-center gap-6 lg:grid-cols-[5fr_7fr] lg:gap-20">
        <div className="min-w-0">
          {section.eyebrow && <Kicker dark>{section.eyebrow}</Kicker>}
          <Title
            id="reviews-title"
            title={section.title}
            accent={section.accent}
            dark
            size="text-[length:clamp(2.9rem,5.4vw,5rem)]"
          />
          {section.subtitle && (
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-[#FFF6E4]/70">
              {section.subtitle}
            </p>
          )}

          {total > 1 && (
            <>
              <div className="mt-10 flex items-center gap-4">
                <RoundButton label={t('previousReview')} onClick={() => step(-1)}>
                  <ArrowLeft className="size-5" strokeWidth={1.5} />
                </RoundButton>
                <RoundButton label={t('nextReview')} onClick={() => step(1)}>
                  <ArrowRight className="size-5" strokeWidth={1.5} />
                </RoundButton>
                <p className="ml-2 text-[15px] text-[#FFF6E4]/60" aria-live="polite">
                  {t('of', { value: current + 1, total })}</p>
              </div>

              <ul className="mt-9 flex flex-wrap gap-2.5">
                {reviews.map((review, i) => (
                  <li key={review.id}>
                    <button
                      type="button"
                      onClick={() => show(i)}
                      aria-pressed={i === current}
                      className={cn(
                        'cursor-pointer rounded-full border px-4 py-2 text-[14px] transition-colors duration-300',
                        i === current
                          ? 'border-[#F3DDA6] bg-[#F3DDA6] font-semibold text-[#2A0710]'
                          : 'border-[#E3C27C]/30 text-[#FFF6E4]/75 hover:border-[#E3C27C] hover:text-[#FFF6E4]',
                        FOCUS,
                      )}
                    >
                      {review.authorName}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div {...swipe} className="grid min-w-0 touch-pan-y pt-16 [perspective:1400px] lg:pt-20">
          {reviews.map((review, i) => {
            const depth = (i - current + total) % total;
            const isFront = depth === 0;
            const isLeaving = leaving === i && !isFront;
            return (
              <ReviewLetter
                key={review.id}
                review={review}
                depth={depth}
                total={total}
                isLeaving={isLeaving}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
