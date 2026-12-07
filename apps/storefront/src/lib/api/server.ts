import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { connection } from 'next/server';
import { getLocale } from 'next-intl/server';
import type {
  CategoryDTO,
  CursorPage,
  HomeDTO,
  PagedResult,
  ProductCardDTO,
  ProductDetailDTO,
  ProductFacets,
  PublicSettingsDTO,
  ReviewDTO,
  ReviewSummaryDTO,
} from '@jan/shared';

/**
 * Server-side access to PUBLIC catalogue/content data only. Responses are cached with
 * tags that the API invalidates after admin edits. Private (cart, account, admin) data is
 * never fetched or cached here — it is loaded in the browser with the user's cookies.
 */
const API = process.env.API_INTERNAL_URL ?? 'http://127.0.0.1:4000';

// `lang` is an argument so each language gets its own cache entry.
async function fetchPublic<T>(path: string, tags: string[], lang: string): Promise<T | null> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 60, expire: 3600 });
  cacheTag(...tags);
  const res = await fetch(`${API}/api${path}`, { headers: { accept: 'application/json', 'x-lang': lang } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${res.status} for ${path}`);
  return (await res.json()) as T;
}

/** Defers to request time so `next build` never needs a running API. */
async function load<T>(path: string, tags: string[]): Promise<T | null> {
  await connection();
  return fetchPublic<T>(path, tags, await getLocale());
}

export async function getSettings(): Promise<PublicSettingsDTO> {
  const s = await load<PublicSettingsDTO>('/storefront/settings', ['settings']);
  if (!s) throw new Error('Settings unavailable');
  return s;
}

export const getHome = () => load<HomeDTO>('/storefront/home', ['home', 'catalog', 'settings']);

export async function getCategories(): Promise<CategoryDTO[]> {
  return (await load<{ items: CategoryDTO[] }>('/catalog/categories', ['catalog']))?.items ?? [];
}

export async function getCategory(slug: string) {
  return (await load<{ category: CategoryDTO }>(`/catalog/categories/${encodeURIComponent(slug)}`, ['catalog', `category:${slug}`]))?.category ?? null;
}

export interface ProductPageData {
  product: ProductDetailDTO;
  similar: ProductCardDTO[];
  recommended: ProductCardDTO[];
  reviewSummary: ReviewSummaryDTO;
}

export const getProduct = (slug: string) => load<ProductPageData>(`/catalog/products/${encodeURIComponent(slug)}`, ['catalog', `product:${slug}`]);

export const getProductReviews = (slug: string, page = 1) =>
  load<PagedResult<ReviewDTO>>(`/catalog/products/${encodeURIComponent(slug)}/reviews?page=${page}&limit=6`, ['catalog', `product:${slug}`]);

export const getFacets = () => load<ProductFacets>('/catalog/facets', ['catalog']);

export async function getProducts(query: URLSearchParams): Promise<CursorPage<ProductCardDTO>> {
  const qs = query.toString();
  return (await load<CursorPage<ProductCardDTO>>(`/catalog/products${qs ? `?${qs}` : ''}`, ['catalog'])) ?? { items: [], nextCursor: null };
}

export async function getServiceAreas(): Promise<{ pincode: string; locality: string; city: string }[]> {
  return (await load<{ items: { pincode: string; locality: string; city: string }[] }>('/storefront/service-areas', ['settings']))?.items ?? [];
}
