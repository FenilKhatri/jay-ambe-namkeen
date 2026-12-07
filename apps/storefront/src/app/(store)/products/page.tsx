import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ShopExperience } from '@/components/shop/shop-experience';
import { ShopSkeleton } from '@/components/shop/shop-skeleton';
import { getCategories, getFacets, getProducts, getSettings } from '@/lib/api/server';
import { normaliseCatalogQuery } from '@/lib/catalog-query';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return {
  title: t('shopAllSnacks'),
  description: t('bananaWafersPotatoWafersBhakharwadi'),
  alternates: { canonical: '/products' },
};
}

async function Shop({ searchParams }: { searchParams: PageProps<'/products'>['searchParams'] }) {
  const query = normaliseCatalogQuery(await searchParams);
  const [initial, facets, categories, { delivery }] = await Promise.all([
    getProducts(new URLSearchParams({ ...query, limit: '12' })),
    getFacets(),
    getCategories(),
    getSettings(),
  ]);
  return (
    <ShopExperience
      initial={initial}
      facets={facets}
      categories={categories.map((c) => ({
        name: c.name,
        slug: c.slug,
        productCount: c.productCount,
        image: c.image,
        description: c.description,
      }))}
      query={query}
      freeDeliveryThreshold={delivery.freeDeliveryThreshold}
    />
  );
}

export default function ProductsPage({ searchParams }: PageProps<'/products'>) {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <Shop searchParams={searchParams} />
    </Suspense>
  );
}
