'use client';

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import type { ImageDTO } from '@jan/shared';
import type { Column } from '@/components/admin/kit';
import { Badge } from '@/components/ui/misc';
import { money } from '@/lib/format';

export interface Row {
  id: string;
  name: string;
  slug: string;
  categoryName: string | null;
  images: ImageDTO[];
  status: 'active' | 'inactive' | 'archived';
  isFeatured: boolean;
  isBestSeller: boolean;
  minPrice: number;
  totalStock: number;
  inStock: boolean;
  variants: { sku: string }[];
}

export function useProductColumns(): Column<Row>[] {
  const t = useTranslations('admin.columns');
  return [
  {
    key: 'p',
    header: t('product'),
    cell: (p) => (
      <span className="flex items-center gap-3">
        <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-cream">{p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="44px" className="object-cover" />}</span>
        <span className="min-w-0">
          <span className="block truncate font-medium">{p.name}</span>
          <span className="text-[12.5px] text-muted">
            {t('packs', { count: p.variants.length })}
          </span>
        </span>
      </span>
    ),
  },
  { key: 'c', header: t('category'), cell: (p) => <span className="text-muted">{p.categoryName ?? '—'}</span> },
  { key: 's', header: t('status'), cell: (p) => <Badge tone={p.status === 'active' ? 'success' : p.status === 'archived' ? 'neutral' : 'saffron'}>{t(`productStatus.${p.status}`)}</Badge> },
  {
    key: 't',
    header: t('tags'),
    cell: (p) => (
      <span className="flex gap-1.5">
        {p.isFeatured && <Badge tone="herb">{t('featured')}</Badge>}
        {p.isBestSeller && <Badge tone="saffron">{t('bestSeller')}</Badge>}
      </span>
    ),
  },
  { key: 'k', header: t('stock'), cell: (p) => <span className={p.totalStock === 0 ? 'font-medium text-danger' : ''}>{p.totalStock}</span> },
  { key: 'r', header: t('from'), align: 'right', cell: (p) => money(p.minPrice) },
  ];
}
