import { productListQuerySchema } from '@jan/shared';

const shape = productListQuerySchema.shape;
type QueryKey = keyof typeof shape;
const isQueryKey = (k: string): k is QueryKey => Object.hasOwn(shape, k);

/**
 * Normalises page searchParams into a validated, minimal query record. Invalid values are
 * dropped rather than erroring, so old or hand-edited links still work.
 */
export function normaliseCatalogQuery(raw: Record<string, string | string[] | undefined>, fixedCategory?: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    const value = Array.isArray(v) ? v[0] : v;
    if (typeof value !== 'string' || value === '' || k === 'cursor' || k === 'limit' || !isQueryKey(k)) continue;
    if (shape[k].safeParse(value).success) out[k] = value;
  }
  if (fixedCategory) out.category = fixedCategory;
  return out;
}
