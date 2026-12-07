import { env } from '../config/env';
import { logger } from './logger';

export const CACHE_TAGS = {
  catalog: 'catalog',
  home: 'home',
  settings: 'settings',
  product: (slug: string) => `product:${slug}`,
  category: (slug: string) => `category:${slug}`,
} as const;

/**
 * Asks the storefront to invalidate cached public pages after an admin mutation.
 * Only public catalog/content tags exist; private data is never cached by the storefront.
 */
export function revalidateStorefront(tags: string[]): void {
  if (!env.REVALIDATE_URL || !env.REVALIDATE_SECRET || tags.length === 0) return;
  void fetch(env.REVALIDATE_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${env.REVALIDATE_SECRET}` },
    body: JSON.stringify({ tags: [...new Set(tags)] }),
    signal: AbortSignal.timeout(5000),
  })
    .then((res) => {
      if (!res.ok) logger.warn({ status: res.status }, 'Storefront revalidation rejected');
    })
    .catch((err: unknown) => logger.warn({ err }, 'Storefront revalidation failed'));
}
