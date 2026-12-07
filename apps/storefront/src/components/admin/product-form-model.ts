import type { ImageDTO, PackUnit } from '@jan/shared';

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  ingredients: string[];
  highlights: string[];
  storage: string | null;
  shelfLife: string | null;
  categoryId: string;
  images: ImageDTO[];
  variants: { _id: string; sku: string; packSize: { value: number; unit: PackUnit }; price: number; salePrice: number | null; stock: number; lowStockThreshold: number; isActive: boolean }[];
  status: 'active' | 'inactive' | 'archived';
  isFeatured: boolean;
  isBestSeller: boolean;
  showOnHomepage: boolean;
  homepageOrder: number;
  sortOrder: number;
  tags: string[];
  seo: { title?: string; description?: string };
}

export interface VariantForm {
  _id?: string;
  sku: string;
  value: string;
  unit: PackUnit;
  price: string;
  salePrice: string;
  stock: string;
  low: string;
  isActive: boolean;
}

export const blankVariant = (): VariantForm => ({ sku: '', value: '', unit: 'g', price: '', salePrice: '', stock: '0', low: '5', isActive: true });
export const rupees = (paise: number) => (paise / 100).toString();
export const toPaise = (s: string) => Math.round(Number(s) * 100);
export const lines = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean);
export const commas = (s: string) => s.split(',').map((l) => l.trim()).filter(Boolean);
