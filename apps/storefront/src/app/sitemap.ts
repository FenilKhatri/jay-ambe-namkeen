import type { MetadataRoute } from 'next';
import type { CursorPage, ProductCardDTO } from '@jan/shared';
import { getCategories, getProducts } from '@/lib/api/server';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const statics = ['', '/products', '/categories', '/about', '/contact', '/shipping-policy', '/return-policy', '/terms', '/privacy-policy'].map((p) => ({ url: `${SITE}${p}`, changeFrequency: 'weekly' as const, priority: p === '' ? 1 : 0.6 }));
  try {
    const categories = await getCategories();
    const products: ProductCardDTO[] = [];
    let cursor: string | null = null;
    // Walk the catalogue with the same cursor pagination the storefront uses.
    for (let i = 0; i < 50; i += 1) {
      const params: URLSearchParams = new URLSearchParams({ limit: '48' });
      if (cursor) params.set('cursor', cursor);
      const page: CursorPage<ProductCardDTO> = await getProducts(params);
      products.push(...page.items);
      cursor = page.nextCursor;
      if (!cursor) break;
    }
    return [
      ...statics,
      ...categories.map((c) => ({ url: `${SITE}/categories/${c.slug}`, changeFrequency: 'weekly' as const, priority: 0.7 })),
      ...products.map((p) => ({ url: `${SITE}/products/${p.slug}`, changeFrequency: 'weekly' as const, priority: 0.8 })),
    ];
  } catch {
    return statics;
  }
}
