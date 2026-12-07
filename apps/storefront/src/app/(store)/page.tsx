import type { Metadata } from 'next';
import { Fragment, Suspense } from 'react';
import type { HomeSectionDTO } from '@jan/shared';
import { HomeHero } from '@/components/home/home-hero';
import { CtaSection, HowItWorksSection, ProductsSection, ReviewsSection, StorySection, WhyChooseUsSection } from '@/components/home/sections';
import { NewsletterSection } from '@/components/layout/newsletter-section';
import { Skeleton } from '@/components/ui/spinner';
import { getHome, getSettings } from '@/lib/api/server';

export async function generateMetadata(): Promise<Metadata> {
  const { store } = await getSettings();
  return {
    title: { absolute: store.seoTitle || store.storeName },
    description: store.seoDescription || store.description,
    alternates: { canonical: '/' },
    openGraph: { title: store.seoTitle || store.storeName, description: store.seoDescription || store.description },
  };
}

/** Blocks that belong to the homepage design, rendered in the order set in admin. Best sellers are not part of it. */
const HOME_DESIGN = new Set<HomeSectionDTO['key']>(['featured', 'why_choose_us', 'how_it_works', 'reviews', 'cta']);

function renderSection(section: HomeSectionDTO) {
  switch (section.key) {
    case 'featured':
      return <ProductsSection key={section.key} section={section} href="/products" />;
    case 'best_sellers':
      return <ProductsSection key={section.key} section={section} href="/products?sort=popular" />;
    case 'all_products':
      return <ProductsSection key={section.key} section={section} href="/products" />;
    case 'why_choose_us':
      return <WhyChooseUsSection key={section.key} section={section} />;
    case 'how_it_works':
      return <HowItWorksSection key={section.key} section={section} />;
    case 'reviews':
      return <ReviewsSection key={section.key} section={section} />;
    case 'cta':
      return <CtaSection key={section.key} section={section} />;
  }
}

async function HomeContent() {
  const [home, settings] = await Promise.all([getHome(), getSettings()]);
  if (!home) return null;
  return (
    <>
      <HomeHero banners={home.banners} categories={home.sections.find((s) => s.key === 'categories')?.categories ?? []} />
      {/* Sections with no eligible content are omitted entirely by the API. */}
      {home.sections.filter((section) => HOME_DESIGN.has(section.key)).map((section) => (
        <Fragment key={section.key}>
          {renderSection(section)}
          {/* The brand story follows the featured products, as in the design. */}
          {section.key === 'featured' && <StorySection description={settings.store.description} />}
        </Fragment>
      ))}
      <NewsletterSection />
    </>
  );
}

function HomeFallback() {
  return (
    <div aria-busy>
      <Skeleton className="h-[min(82svh,760px)] min-h-[520px] w-full rounded-none" />
      <div className="container-page grid grid-cols-2 gap-5 py-20 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="aspect-[4/5]" />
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
