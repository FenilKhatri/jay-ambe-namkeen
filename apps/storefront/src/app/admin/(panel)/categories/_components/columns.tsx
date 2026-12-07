'use client';

import { useTranslations } from 'next-intl';
import { Pencil, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { Can, type Column } from '@/components/admin/kit';
import { Badge } from '@/components/ui/misc';
import type { Cat } from './use-category-editor';

export function useCategoryColumns(onEdit: (c: Cat) => void, onDelete: (c: Cat) => void): Column<Cat>[] {
  const t = useTranslations('admin.columns');
  return [
    {
      key: 'n',
      header: t('category'),
      cell: (c) => (
        <span className="flex items-center gap-3">
          <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-cream">{c.image && <Image src={c.image.url} alt="" fill sizes="44px" className="object-cover" />}</span>
          <span>
            <span className="block font-medium">{c.name}</span>
            <span className="text-[12.5px] text-muted">/{c.slug}</span>
          </span>
        </span>
      ),
    },
    { key: 'p', header: t('products'), cell: (c) => t('liveTotal', { live: c.activeProductCount, total: c.productCount }) },
    { key: 'o', header: t('order'), cell: (c) => c.sortOrder },
    { key: 's', header: t('status'), cell: (c) => <Badge tone={c.isActive ? 'success' : 'neutral'}>{c.isActive ? t('visible') : t('hidden')}</Badge> },
    {
      key: 'a',
      header: '',
      align: 'right',
      cell: (c) => (
        <Can permission="catalog.write">
          <span className="inline-flex gap-1">
            <button type="button" aria-label={t('edit', { name: c.name })} onClick={() => onEdit(c)} className="inline-flex size-9 items-center justify-center rounded-full text-ink-soft hover:bg-cream hover:text-herb">
              <Pencil className="size-4" />
            </button>
            <button type="button" aria-label={t('delete', { name: c.name })} onClick={() => onDelete(c)} className="inline-flex size-9 items-center justify-center rounded-full text-ink-soft hover:bg-cream hover:text-danger">
              <Trash2 className="size-4" />
            </button>
          </span>
        </Can>
      ),
    },
  ];
}
