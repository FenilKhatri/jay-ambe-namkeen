import type { ProductDetailDTO, ReviewSummaryDTO } from '@jan/shared';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

/** schema.org Product structured data for the product page. */
export function productJsonLd(product: ProductDetailDTO, storeName: string, reviewSummary: ReviewSummaryDTO) {
  const offers = product.variants.map((v) => ({
    '@type': 'Offer',
    sku: v.sku,
    price: (v.unitPrice / 100).toFixed(2),
    priceCurrency: 'INR',
    availability: v.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    url: `${SITE}/products/${product.slug}`,
  }));
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.shortDescription || product.description.slice(0, 300),
    image: product.images.map((i) => i.url),
    brand: { '@type': 'Brand', name: storeName },
    category: product.category?.name,
    offers,
    ...(reviewSummary.count > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: reviewSummary.average, reviewCount: reviewSummary.count } } : {}),
  };
}
