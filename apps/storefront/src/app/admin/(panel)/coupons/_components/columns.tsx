'use client';

import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import { Pencil, Trash2 } from 'lucide-react';
import type { Column } from '@/components/admin/kit';
import { Badge } from '@/components/ui/misc';
import { formatDate, money } from '@/lib/format';
import type { Coupon } from './coupon-form';

export function useCouponColumns(onEdit: (c: Coupon) => void, onDelete: (c: Coupon) => void): Column<Coupon>[] {
  const F = useFormat();
  const t = useTranslations('admin.columns');
  return [
    { key: 'c', header: t('code'), cell: (c) => <span className="font-mono text-[13.5px] font-semibold tracking-wider">{c.code}</span> },
    { key: 'v', header: t('discount'), cell: (c) => (c.discountType === 'percentage' ? (c.maxDiscount ? t('percentOffMax', { value: c.value, max: money(c.maxDiscount) }) : t('percentOff', { value: c.value })) : t('amountOff', { amount: money(c.value) })) },
    { key: 'm', header: t('minOrder'), cell: (c) => (c.minOrderAmount ? money(c.minOrderAmount) : '—') },
    { key: 'u', header: t('used'), cell: (c) => `${c.usedCount}${c.usageLimit ? ` / ${c.usageLimit}` : ''}` },
    { key: 'e', header: t('expires'), cell: (c) => (c.expiresAt ? F.date(c.expiresAt) : t('never')) },
    { key: 's', header: t('status'), cell: (c) => <Badge tone={c.isActive ? 'success' : 'neutral'}>{c.isActive ? t('active') : t('off')}</Badge> },
    {
      key: 'a',
      header: '',
      align: 'right',
      cell: (c) => (
        <span className="inline-flex gap-1">
          <button type="button" aria-label={t('edit', { name: c.code })} onClick={() => onEdit(c)} className="inline-flex size-9 items-center justify-center rounded-full text-ink-soft hover:bg-cream hover:text-herb">
            <Pencil className="size-4" />
          </button>
          <button type="button" aria-label={t('delete', { name: c.code })} onClick={() => onDelete(c)} className="inline-flex size-9 items-center justify-center rounded-full text-ink-soft hover:bg-cream hover:text-danger">
            <Trash2 className="size-4" />
          </button>
        </span>
      ),
    },
  ];
}
