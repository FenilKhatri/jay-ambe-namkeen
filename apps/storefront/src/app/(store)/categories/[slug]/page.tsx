import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageHero } from '@/components/layout/page-hero';
import { ProductBrowser } from '@/components/product/product-browser';
import { ProductGridSkeleton } from '@/components/product/skeletons';
import { Skeleton } from '@/components/ui/spinner';
import { getCategories, getCategory, getFacets, getProducts, getSettings } from '@/lib/api/server';
import { normaliseCatalogQuery } from '@/lib/catalog-query';

export async function generateMetadata({ params }: PageProps<'/categories/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) return { title: (await getTranslations('meta'))('categoryNotFound') };
  return {
    title: category.seo.title ?? category.name,
    description: category.seo.description ?? category.description,
    alternates: { canonical: `/categories/${category.slug}` },
    openGraph: { title: category.name, description: category.description, images: category.image ? [{ url: category.image.url }] : [] },
  };
}

async function CategoryContent({ params, searchParams }: PageProps<'/categories/[slug]'>) {
  const t = await getTranslations('app.store.categories.slug.page');
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) notFound();
  const query = normaliseCatalogQuery(await searchParams, slug);
  const [initial, facets, categories, settings] = await Promise.all([getProducts(new URLSearchParams({ ...query, limit: '12' })), getFacets(), getCategories(), getSettings()]);

  return (
    <>
      <PageHero
        crumbs={[{ label: t('home'), href: '/' }, { label: t('shop'), href: '/products' }, { label: category.name }]}
        title={category.name}
        description={category.description}
        image={category.image ?? { url: '/images/hero/hero-1.jpg', alt: category.name }}
        freeDeliveryThreshold={settings.delivery.freeDeliveryThreshold}
      >
        <p className="mt-4 text-[14px] text-paper/70">
          {t('inThisCollection', { productCount: category.productCount, value: category.productCount === 1 ? 'product' : 'products' })}</p>
      </PageHero>
      <div className="container-page pb-20 pt-10">
        <ProductBrowser
          initial={initial}
          facets={facets}
          categories={categories.map((c) => ({ name: c.name, slug: c.slug, productCount: c.productCount, image: c.image }))}
          query={query}
          fixedCategory={slug}
        />
      </div>
    </>
  );
}

export default function CategoryPage(props: PageProps<'/categories/[slug]'>) {
  return (
    <Suspense
      fallback={
        <div className="container-page pt-6">
          <Skeleton className="mb-10 h-[340px] w-full rounded-[28px]" />
          <ProductGridSkeleton />
        </div>
      }
    >
      <CategoryContent {...props} />
    </Suspense>
  );
}
