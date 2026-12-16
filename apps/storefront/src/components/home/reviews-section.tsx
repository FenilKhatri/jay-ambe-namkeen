import { useTranslations } from 'next-intl';
import { BadgeCheck, Star } from 'lucide-react';
import Link from 'next/link';
import type { HomeSectionDTO } from '@jan/shared';
import { joinTitle, SectionHeading } from './section-heading';

type Section = Extract<HomeSectionDTO, { key: 'reviews' }>;

/** Customer reviews picked in admin, three to a row, each linked to the snack it is about. */
export function ReviewsSection({ section }: { section: Section }) {
  const t = useTranslations('components.home.reviewsSection');
  const reviews = section.reviews.slice(0, 6);
  if (reviews.length === 0) return null;
  return (
    <section aria-labelledby="home-reviews" className="bg-cream py-16 md:py-24">
      <div className="container-page">
        <SectionHeading
          id="home-reviews"
          title={joinTitle(section.title, section.accent) || t('whatCustomersSay')}
          subtitle={section.subtitle}
        />
        <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {reviews.map((r) => (
            <li key={r.id} className="bg-paper flex flex-col rounded-[20px] p-6 md:p-7">
              <p className="flex gap-0.5" aria-label={t('ratedOutOf5', { rating: r.rating })}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    aria-hidden
                    className={
                      n <= r.rating ? 'fill-gold text-gold size-4' : 'text-line-strong size-4'
                    }
                    strokeWidth={1.5}
                  />
                ))}
              </p>
              {r.title && (
                <h3 className="text-ink mt-4 text-[18px] font-semibold tracking-normal [font-stretch:100%]">
                  {r.title}
                </h3>
              )}
              <blockquote className="text-ink-soft mt-2 flex-1 text-[16px] leading-relaxed">
                {r.body}
              </blockquote>
              <footer className="border-line mt-6 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-[14px]">
                <span className="text-ink flex items-center gap-1.5 font-semibold">
                  {r.authorName}
                  {r.verifiedPurchase && (
                    <BadgeCheck className="text-herb size-4" aria-label={t('verifiedBuyer')} />
                  )}
                </span>
                {r.product && (
                  <Link href={`/products/${r.product.slug}`} className="text-herb hover:underline">
                    {r.product.name}
                  </Link>
                )}
              </footer>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
