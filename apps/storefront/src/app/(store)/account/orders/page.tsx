'use client';

import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import { Package } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { SOCKET_EVENTS, type OrderSummaryDTO, type PagedResult } from '@jan/shared';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/account/status';
import { Button, ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/misc';
import { Skeleton } from '@/components/ui/spinner';
import { api } from '@/lib/api/client';
import { money } from '@/lib/format';
import { useSocketEvent } from '@/providers/realtime-provider';

export default function OrdersPage() {
  const F = useFormat();
  const t = useTranslations('app.store.account.orders.page');
  const [data, setData] = useState<PagedResult<OrderSummaryDTO> | null>(null);
  const [page, setPage] = useState(1);

  const load = useCallback(async (p: number) => {
    const next = await api<PagedResult<OrderSummaryDTO>>(`/account/orders?page=${p}&limit=10`);
    setData((prev) => (p === 1 || !prev ? next : { ...next, items: [...prev.items, ...next.items] }));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch on mount; state is set after the await, not synchronously
    void load(1);
  }, [load]);
  useSocketEvent(SOCKET_EVENTS.orderUpdated, () => void load(1));

  return (
    <div>
      <title>{t('ordersJayAmbeNamkeen')}</title>
      <h1 className="mb-8 text-4xl md:text-5xl">
        {t.rich('yourOrders', { em0: (c) => <em className="text-gold-deep">{c}</em> })}</h1>
      {!data ? (
        <Skeleton className="h-64 w-full" />
      ) : data.items.length === 0 ? (
        <EmptyState icon={<Package className="size-8" strokeWidth={1.3} />} title={t('noOrdersYet')} description={t('whenYouPlaceAnOrder')} action={<ButtonLink href="/products">{t('startShopping')}</ButtonLink>} />
      ) : (
        <>
          <ul className="flex flex-col gap-4">
            {data.items.map((o) => (
              <li key={o.id}>
                <Link href={`/account/orders/${o.id}`} className="group flex flex-col gap-4 rounded-2xl border border-line bg-paper p-5 transition-colors hover:border-line-strong sm:flex-row sm:items-center">
                  <div className="flex items-center gap-4 sm:flex-1">
                    <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-cream">{o.firstItemImage && <Image src={o.firstItemImage.url} alt="" fill sizes="64px" className="object-cover" />}</div>
                    <div className="min-w-0">
                      <p className="truncate font-serif text-lg group-hover:underline">{o.firstItemName}</p>
                      <p className="text-[13px] text-muted">
                        {t('pack', { orderNumber: o.orderNumber, date: F.date(o.createdAt), itemCount: o.itemCount, value: o.itemCount === 1 ? '' : 's' })}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    <OrderStatusBadge status={o.status} />
                    <PaymentStatusBadge status={o.paymentStatus} />
                  </div>
                  <p className="font-serif text-xl tabular-nums sm:w-28 sm:text-right">{money(o.total)}</p>
                </Link>
              </li>
            ))}
          </ul>
          {page < data.totalPages && (
            <Button
              variant="outline"
              className="mt-6"
              onClick={() => {
                const next = page + 1;
                setPage(next);
                void load(next);
              }}
            >
              {t('loadOlderOrders')}</Button>
          )}
        </>
      )}
    </div>
  );
}
