import { useTranslations } from 'next-intl';
import { Star } from 'lucide-react';
import type { ReviewDTO } from '@jan/shared';
import { cn } from '@/lib/cn';
import { BRASS_RING, EASE, FOIL_WINE, display } from './theme';

function Stars({ rating }: { rating: number }) {
  const t = useTranslations('components.home.sections.reviewLetter');
  return (
    <div className="flex gap-1" role="img" aria-label={t('outOf5Stars', { rating })}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          aria-hidden
          className={cn(
            'size-5',
            i < Math.round(rating)
              ? 'fill-[#BD9142] text-[#BD9142]'
              : 'fill-transparent text-[#CDBB9C]',
          )}
          strokeWidth={1.4}
        />
      ))}
    </div>
  );
}

/** One letter in the reviews deck; `depth` 0 is the front card, higher sits further back. */
export function ReviewLetter({
  review,
  depth,
  total,
  isLeaving,
}: {
  review: ReviewDTO;
  depth: number;
  total: number;
  isLeaving: boolean;
}) {
  const t = useTranslations('components.home.sections.reviewLetter');
  const isFront = depth === 0;
  const long = review.body.length > 190;
  return (
    <figure
      aria-hidden={!isFront}
      className={cn(
        'relative flex min-h-[420px] min-w-0 flex-col justify-between rounded-[6px] bg-[linear-gradient(155deg,#FFFDF8,#F5E9D6)] p-8 text-[#2D0A13] shadow-[0_50px_70px_-35px_rgb(0_0_0/0.8)] transition-[transform,opacity] duration-700 [grid-area:1/1] motion-reduce:transition-none md:min-h-[480px] md:p-14',
        EASE,
        !isFront && 'pointer-events-none',
      )}
      style={{
        transform: isLeaving
          ? 'translateX(-38%) translateZ(40px) rotateZ(-9deg) rotateY(18deg)'
          : `translateY(${-depth * 36}px) translateZ(${-depth * 90}px) rotateZ(${isFront ? 0 : depth % 2 ? 2 : -2}deg)`,
        opacity: isLeaving || depth > 2 ? 0 : 1,
        zIndex: isLeaving ? total + 1 : total - depth,
      }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-3 rounded-[3px] border border-[#C8A15A]/55"
      />
      {/* Shade for the cards waiting behind */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 rounded-[6px] bg-[#8A6226] transition-opacity duration-700"
        style={{ opacity: isFront || isLeaving ? 0 : Math.min(0.2 + depth * 0.22, 0.75) }}
      />

      <div className="relative">
        <span
          aria-hidden
          className={cn(
            display.className,
            FOIL_WINE,
            'block h-16 text-[120px] leading-none md:h-20 md:text-[150px]',
          )}
        >
          “
        </span>
        <blockquote
          className={cn(
            display.className,
            'mt-3 break-words',
            long
              ? 'text-[20px] leading-[1.6] md:text-[25px]'
              : 'text-[27px] leading-[1.42] md:text-[38px]',
          )}
        >
          {review.body}
        </blockquote>
      </div>

      <figcaption className="relative mt-10 flex flex-wrap items-center justify-between gap-5 border-t border-[#C8A15A]/45 pt-7">
        <span className="flex min-w-0 items-center gap-4">
          <span
            aria-hidden
            className={cn('block size-14 shrink-0 rounded-full p-[2px]', BRASS_RING)}
          >
            <span
              className={cn(
                display.className,
                'grid size-full place-items-center rounded-full bg-[#4B0C1C] text-2xl text-[#F9E8B6]',
              )}
            >
              {review.authorName.trim().charAt(0).toUpperCase()}
            </span>
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[18px] font-semibold">{review.authorName}</span>
            <span className="block text-[14px] text-[#7A625C]">
              {review.verifiedPurchase ? t('verifiedPurchase') : t('customer')}
            </span>
          </span>
        </span>
        <Stars rating={review.rating} />
      </figcaption>
    </figure>
  );
}
