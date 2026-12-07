import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Leaf, ShieldCheck, Truck } from 'lucide-react';
import { Suspense } from 'react';
import { ProductGallery } from '@/components/product/gallery';
import { ProductGrid } from '@/components/product/product-card';
import { PurchasePanel } from '@/components/product/purchase-panel';
import { ReportProductButton } from '@/components/product/report-product';
import { ProductReviews } from '@/components/product/reviews';
import { Badge, Rating, SectionHeading } from '@/components/ui/misc';
import { Skeleton } from '@/components/ui/spinner';
import { getProduct, getProductReviews, getSettings } from '@/lib/api/server';
import { productJsonLd } from './product-json-ld';
import { ProductDetails } from './product-details';

export async function generateMetadata({ params }: PageProps<'/products/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProduct(slug);
  if (!data) return { title: (await getTranslations('meta'))('productNotFound') };
  const p = data.product;
  return {
    title: p.seo.title ?? p.name,
    description: p.seo.description ?? p.shortDescription,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title: p.name, description: p.shortDescription, images: p.images.slice(0, 1).map((i) => ({ url: i.url, alt: i.alt })) },
  };
}

async function ProductContent({ params }: PageProps<'/products/[slug]'>) {
  const t = await getTranslations('app.store.products.slug.page');
  const { slug } = await params;
  const [data, settings, reviews] = await Promise.all([getProduct(slug), getSettings(), getProductReviews(slug)]);
  if (!data) notFound();
  const { product, similar, recommended, reviewSummary } = data;
  // One full row: same-shelf items first, favourites fill the gaps.
  const more = [...similar, ...recommended]
    .filter((p, i, all) => all.findIndex((q) => q.id === p.id) === i)
    .slice(0, 4);

  const jsonLd = productJsonLd(product, settings.store.storeName, reviewSummary);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <div className="container-page pb-20 pt-6 md:pt-10">
        <nav aria-label={t('breadcrumb')} className="mb-6 text-[13px] text-muted md:mb-10">
          <Link href="/" className="transition-colors hover:text-herb">
            {t('home')}</Link>
          <span className="mx-2 text-faint">/</span>
          <Link href="/products" className="transition-colors hover:text-herb">
            {t('shop')}</Link>
          {product.category && (
            <>
              <span className="mx-2 text-faint">/</span>
              <Link href={`/categories/${product.category.slug}`} className="transition-colors hover:text-herb">
                {product.category.name}
              </Link>
            </>
          )}
        </nav>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16 xl:gap-24">
          <ProductGallery images={product.images} name={product.name} />

          <div className="lg:sticky lg:top-24 lg:self-start">
            <div className="flex flex-wrap gap-2">
              {product.isBestSeller && <Badge tone="saffron">{t('bestSeller')}</Badge>}
              {product.isFeatured && <Badge tone="herb">{t('featured')}</Badge>}
            </div>
            <h1 className="mt-4 text-[2.5rem] leading-[1.02] md:text-[3.25rem]">{product.name}</h1>
            {reviewSummary.count > 0 && (
              <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-[13px] text-muted hover:text-ink">
                <Rating value={reviewSummary.average} /> {reviewSummary.average.toFixed(1)} · {reviewSummary.count}  {t('review')}{reviewSummary.count === 1 ? '' : 's'}
              </a>
            )}
            {product.shortDescription && <p className="mt-5 text-[1.05rem] leading-relaxed text-ink-soft">{product.shortDescription}</p>}

            <div className="mt-8">
              <PurchasePanel product={product} delivery={settings.delivery} />
            </div>

            <ul className="mt-8 grid grid-cols-3 gap-3 text-center text-[12.5px] text-ink-soft">
              {[
                { Icon: Leaf, text: t('friedFreshInSmallBatches') },
                { Icon: ShieldCheck, text: t('sealedTheSameDay') },
                { Icon: Truck, text: t('payOnDelivery') },
              ].map(({ Icon, text }) => (
                <li key={text} className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-cream/50 px-2 py-4">
                  <Icon className="size-5 text-herb" strokeWidth={1.5} />
                  {text}
                </li>
              ))}
            </ul>

            <ProductDetails product={product} policyNote={settings.policy.policyNote} />
            <div className="mt-6">
              <ReportProductButton productId={product.id} productName={product.name} slug={product.slug} />
            </div>
          </div>
        </div>

        <div className="mt-20 md:mt-28">
          <ProductReviews productId={product.id} slug={product.slug} summary={reviewSummary} initial={reviews} />
        </div>

        {more.length > 0 && (
          <section className="mt-20 border-t border-line pt-16 md:mt-28">
            <SectionHeading eyebrow={t('fromTheSameShelf')} title={t('youMayAlso')} accent="like" />
            <ProductGrid products={more} />
          </section>
        )}
      </div>
    </>
  );
}

export default function ProductPage(props: PageProps<'/products/[slug]'>) {
  return (
    <Suspense
      fallback={
        <div className="container-page grid grid-cols-1 gap-10 py-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
          <Skeleton className="aspect-[4/5] w-full" />
          <div className="flex flex-col gap-4">
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      }
    >
      <ProductContent {...props} />
    </Suspense>
  );
}
