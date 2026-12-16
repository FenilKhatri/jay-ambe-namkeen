import { useTranslations } from 'next-intl';
import type { HomeSectionDTO } from '@jan/shared';
import { ProductGrid } from '@/components/product/product-card';
import { joinTitle, SectionHeading } from './section-heading';

type ProductSection = Extract<
  HomeSectionDTO,
  { key: 'featured' | 'best_sellers' | 'all_products' }
>;

export function ProductsSection({ section, href }: { section: ProductSection; href: string }) {
  const t = useTranslations('components.home.productsSection');
  const id = `home-${section.key}`;
  return (
    <section aria-labelledby={id} className="py-16 md:py-24">
      <div className="container-page">
        <SectionHeading
          id={id}
          title={joinTitle(section.title, section.accent)}
          subtitle={section.subtitle}
          action={{ href, label: t('viewAll') }}
        />
        <ProductGrid products={section.products} className="mt-8 md:mt-10" />
      </div>
    </section>
  );
}
