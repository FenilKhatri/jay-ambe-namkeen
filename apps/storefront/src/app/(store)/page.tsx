import type { Metadata } from 'next';
import { Fragment, Suspense } from 'react';
import type { HomeSectionDTO } from '@jan/shared';
import { CategoryStrip } from '@/components/home/category-strip';
import { CtaSection } from '@/components/home/cta-band';
import { DeliveryBand } from '@/components/home/delivery-band';
import { HomeHero } from '@/components/home/home-hero';
import { HowItWorksSection } from '@/components/home/how-it-works';
import { ProductsSection } from '@/components/home/products-section';
import { ReviewsSection } from '@/components/home/reviews-section';
import { joinTitle } from '@/components/home/section-heading';
import { StorySection } from '@/components/home/story-section';
import { WhyChooseUsSection } from '@/components/home/why-choose-us';
import { Skeleton } from '@/components/ui/spinner';
import { getHome, getSettings } from '@/lib/api/server';

export async function generateMetadata(): Promise<Metadata> {
  const { store } = await getSettings();
  return {
    title: { absolute: store.seoTitle || store.storeName },
    description: store.seoDescription || store.description,
    alternates: { canonical: '/' },
    openGraph: {
      title: store.seoTitle || store.storeName,
      description: store.seoDescription || store.description,
    },
  };
}

/** Blocks that belong to the homepage design, rendered in the order set in admin. Best sellers are not part of it. */
const HOME_DESIGN = new Set<HomeSectionDTO['key']>([
  'featured',
  'why_choose_us',
  'how_it_works',
  'reviews',
  'cta',
]);

function renderSection(section: HomeSectionDTO) {
  switch (section.key) {
    case 'featured':
      return <ProductsSection section={section} href="/products" />;
    case 'best_sellers':
      return <ProductsSection section={section} href="/products?sort=popular" />;
    case 'all_products':
      return <ProductsSection section={section} href="/products" />;
    case 'why_choose_us':
      return <WhyChooseUsSection section={section} />;
    case 'how_it_works':
      return <HowItWorksSection section={section} />;
    case 'reviews':
      return <ReviewsSection section={section} />;
    case 'cta':
      return <CtaSection section={section} />;
  }
}

async function HomeContent() {
  const [home, settings] = await Promise.all([getHome(), getSettings()]);
  if (!home) return null;
  const categories = home.sections.find((s) => s.key === 'categories');
  return (
    <>
      <HomeHero
        banners={home.banners}
        deliveryText={settings.delivery.estimatedDeliveryText || null}
      />
      {categories?.key === 'categories' && (
        <CategoryStrip
          title={joinTitle(categories.title, categories.accent)}
          categories={categories.categories}
        />
      )}
      {/* Sections with no eligible content are omitted entirely by the API. */}
      {home.sections
        .filter((section) => HOME_DESIGN.has(section.key))
        .map((section) => (
          <Fragment key={section.key}>
            {renderSection(section)}
            {/* Who makes it and where it goes, right after the first products. */}
            {section.key === 'featured' && (
              <>
                <StorySection description={settings.store.description} />
                {settings.delivery.deliveryEnabled && <DeliveryBand delivery={settings.delivery} />}
              </>
            )}
          </Fragment>
        ))}
    </>
  );
}

function HomeFallback() {
  return (
    <div aria-busy>
      <Skeleton className="bg-herb-deep -mt-[100px] h-[100svh] max-h-[1000px] min-h-[620px] w-full rounded-none md:-mt-[108px]" />
      <div className="container-page grid grid-cols-2 gap-5 py-20 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="aspect-square rounded-[18px]" />
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeFallback />}>
      <HomeContent />
    </Suspense>
  );
}
