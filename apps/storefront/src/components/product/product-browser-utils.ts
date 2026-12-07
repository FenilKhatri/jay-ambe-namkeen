import { formatPackSize, type ImageDTO, type PackUnit } from '@jan/shared';

export interface BrowserCategory {
  name: string;
  slug: string;
  productCount: number;
  image?: ImageDTO | null;
}

export type UpdateQuery = (patch: Record<string, string | null>) => void;

export const FILTER_KEYS = ['q', 'category', 'minPrice', 'maxPrice', 'pack', 'rating', 'inStock'] as const;

export function packLabel(key: string): string {
  const m = /^(\d+(?:\.\d+)?)(g|kg|ml|l|pcs)$/.exec(key);
  return m ? formatPackSize(Number(m[1]), m[2] as PackUnit) : key;
}

export function chipLabel(key: string, value: string, categories: BrowserCategory[]): string {
  switch (key) {
    case 'q':
      return `“${value}”`;
    case 'category':
      return categories.find((c) => c.slug === value)?.name ?? value;
    case 'minPrice':
      return `From ₹${Number(value) / 100}`;
    case 'maxPrice':
      return `Up to ₹${Number(value) / 100}`;
    case 'pack':
      return packLabel(value);
    case 'rating':
      return `${value}★ & above`;
    case 'inStock':
      return 'In stock';
    default:
      return value;
  }
}
