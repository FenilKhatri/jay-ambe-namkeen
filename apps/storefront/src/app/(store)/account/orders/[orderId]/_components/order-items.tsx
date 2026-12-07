'use client';

import { useTranslations } from 'next-intl';
import { RotateCcw } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { OrderDTO } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { money } from '@/lib/format';
import { Card } from './card';

export function OrderItems({ order, delivered, reordering, onReorder }: { order: OrderDTO; delivered: boolean; reordering: boolean; onReorder: (itemId?: string) => Promise<void> }) {
  const t = useTranslations('app.store.account.orders.orderId.components.orderItems');
  return (
    <Card
      title={t('items')}
      action={
        <Button size="sm" variant="outline" icon={<RotateCcw className="size-4" />} loading={reordering} onClick={() => void onReorder()}>
          {t('reorderAll')}
        </Button>
      }
    >
      <ul className="divide-y divide-line">
        {order.items.map((i) => (
          <li key={i.id} className="flex gap-4 py-4 first:pt-0">
            <Link href={`/products/${i.slug}`} className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-cream">
              {i.image && <Image src={i.image.url} alt={i.image.alt} fill sizes="64px" className="object-cover" />}
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={`/products/${i.slug}`} className="font-medium hover:underline">
                {i.name}
              </Link>
              <p className="text-[13px] text-muted">
                {i.packLabel} · {i.quantity} × {money(i.unitPrice)}
              </p>
              <div className="mt-2 flex flex-wrap gap-3 text-[13px]">
                <button type="button" onClick={() => void onReorder(i.id)} className="underline underline-offset-4 hover:text-herb">
                  {t('buyAgain')}</button>
                {delivered && !i.reviewed && (
                  <Link href={`/products/${i.slug}#reviews`} className="underline underline-offset-4 hover:text-herb">
                    {t('reviewProduct')}</Link>
                )}
                {i.reviewed && <span className="text-success">{t('reviewed')}</span>}
              </div>
            </div>
            <p className="text-[15px] tabular-nums">{money(i.lineTotal)}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
