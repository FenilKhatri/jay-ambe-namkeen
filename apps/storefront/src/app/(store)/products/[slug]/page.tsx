import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Flame, PackageCheck, Wallet } from 'lucide-react';
import { Suspense } from 'react';
import { ProductGallery } from '@/components/product/gallery';
import { ProductGrid } from '@/components/product/product-card';
import { PurchasePanel } from '@/components/product/purchase-panel';
import { ReportProductButton } from '@/components/product/report-product';
import { ProductReviews } from '@/components/product/reviews';
import { SectionHeading } from '@/components/home/section-heading';
import { Rating } from '@/components/ui/misc';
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
      <div className="container-page pt-6 pb-24 md:pt-8">
        <nav aria-label={t('breadcrumb')} className="text-muted mb-6 text-[14px] md:mb-8">
          <Link href="/" className="hover:text-ink transition-colors">
            {t('home')}
          </Link>
          <span className="text-faint mx-2">/</span>
          <Link href="/products" className="hover:text-ink transition-colors">
            {t('shop')}
          </Link>
          {product.category && (
            <>
              <span className="text-faint mx-2">/</span>
              <Link href={`/categories/${product.category.slug}`} className="hover:text-ink transition-colors">
                {product.category.name}
              </Link>
            </>
          )}
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14 xl:gap-20">
          <ProductGallery images={product.images} name={product.name} />

          <div>
            {product.isBestSeller && <p className="bg-gold text-ink mb-4 inline-block rounded-[6px] px-2.5 py-1 text-[13.5px] font-semibold">{t('bestSeller')}</p>}
            <h1 className="text-ink text-[clamp(2.4rem,4.6vw,3.8rem)] leading-[0.95]">{product.name}</h1>
            {reviewSummary.count > 0 && (
              <a href="#reviews" className="text-muted hover:text-ink mt-3 inline-flex items-center gap-2 text-[14.5px]">
                <Rating value={reviewSummary.average} /> {reviewSummary.average.toFixed(1)} ({t('reviewCount', { count: reviewSummary.count })})
              </a>
            )}
            {product.shortDescription && <p className="text-ink-soft mt-4 max-w-lg text-[17px] leading-relaxed">{product.shortDescription}</p>}

            <div className="mt-7">
              <PurchasePanel product={product} delivery={settings.delivery} />
            </div>

            <ul className="text-ink-soft mt-8 flex flex-col gap-3 text-[15px] sm:flex-row sm:flex-wrap sm:gap-x-6">
              {[
                { Icon: Flame, text: t('friedFreshInSmallBatches') },
                { Icon: PackageCheck, text: t('sealedTheSameDay') },
                { Icon: Wallet, text: t('payOnDelivery') },
              ].map(({ Icon, text }) => (
                <li key={text} className="flex items-center gap-2">
                  <Icon className="text-herb size-[18px]" strokeWidth={1.7} aria-hidden />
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
          <section className="border-line mt-20 border-t pt-16 md:mt-24">
            <SectionHeading title={t('youMayAlsoLike')} action={{ href: '/products', label: t('viewAllSnacks') }} className="mb-8 md:mb-10" />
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
          <Skeleton className="aspect-square w-full rounded-[24px]" />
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
