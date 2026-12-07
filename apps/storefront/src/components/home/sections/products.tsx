'use client';

import { useTranslations } from 'next-intl';
import { ProductGrid } from '@/components/product/product-card';
import { cn } from '@/lib/cn';
import { type Section, sans } from './theme';
import { LineButton } from './buttons';
import { Kicker, Ornament, Title } from './primitives';

/* ==========================================================================
 * 2. PRODUCTS: a calm, bright showroom so the products lead
 * ========================================================================== */

const PRODUCT_GROUND = {
  featured: 'bg-[linear-gradient(180deg,#FFFCF8_0%,#F9F2EA_100%)]',
  best_sellers: 'bg-[linear-gradient(180deg,#FBF0EC_0%,#F6E6E0_100%)]',
  all_products: 'bg-[linear-gradient(180deg,#F9F2EA_0%,#FFFCF8_100%)]',
} as const;

export function ProductsSection({
  section,
  href,
}: {
  section: Section<'featured' | 'best_sellers' | 'all_products'>;
  href: string;
}) {
  const t = useTranslations('components.home.sections.products');
  const headingId = `${section.key}-title`;
  return (
    <section
      className={cn(
        sans.className,
        PRODUCT_GROUND[section.key],
        'relative isolate overflow-hidden py-20 md:py-28',
      )}
      aria-labelledby={headingId}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {[0, 34, 68].map((inset) => (
          <span
            key={inset}
            className="absolute rounded-t-full border border-b-0 border-[#C8A15A]/20"
            style={{ top: 48 + inset, right: -150 + inset, width: 520 - inset * 2, height: 420 }}
          />
        ))}
      </div>

      <div className="container-page">
        <header className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            {section.eyebrow && <Kicker>{section.eyebrow}</Kicker>}
            <Title id={headingId} title={section.title} accent={section.accent} />
            {section.subtitle && (
              <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-[#6A5552]">
                {section.subtitle}
              </p>
            )}
          </div>
          <LineButton href={href}>{t('viewAllProducts')}</LineButton>
        </header>

        <Ornament className="my-12 md:my-14" />

        <ProductGrid products={section.products} variant="simple" />
      </div>
    </section>
  );
}
