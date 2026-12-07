'use client';

import { useFormat } from '@/i18n/format';
import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { ORDER_STATUS_LABELS, ORDER_TRANSITIONS, type OrderDTO } from '@jan/shared';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/account/status';
import { OrderTimeline } from '@/components/account/order-timeline';
import { Can, ErrorNote, PageHeader, Panel, useAdminQuery } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/field';
import { Skeleton } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { CustomerPanel, OrderItemsPanel } from './_components/order-panels';
import { PaymentPanel } from './_components/payment-panel';

export default function AdminOrderPage() {
  const F = useFormat();
  const L = useLabel();
  const t = useTranslations('app.admin.panel.orders.id.page');
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { data, loading, error, reload } = useAdminQuery<{ order: OrderDTO }>(`/orders/${id}`);
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const order = data?.order;

  const run = async (path: string, body: unknown, done: string) => {
    setBusy(true);
    setFormError(null);
    try {
      await api(`/admin/orders/${id}/${path}`, { method: 'POST', body });
      toast({ tone: 'success', title: done });
      setRemarks('');
      await reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading && !order) return <Skeleton className="h-96 w-full rounded-2xl" />;
  if (!order) return <ErrorNote message={error ?? t('orderNotFound')} />;

  const next = ORDER_TRANSITIONS[order.status];

  return (
    <>
      <Link href="/admin/orders" className="mb-4 inline-flex items-center gap-2 text-[13px] text-muted hover:text-herb">
        <ArrowLeft className="size-4" />  {t('allOrders')}</Link>
      <PageHeader
        title={t('order')}
        accent={order.orderNumber}
        description={t('placed', { dateTime: F.dateTime(order.createdAt) })}
        actions={
          <>
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.payment.status} />
          </>
        }
      />
      <ErrorNote message={formError} />
      <div className="mt-4 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <Panel title={t('progress')}>
            <OrderTimeline order={order} />
          </Panel>
          <OrderItemsPanel order={order} />
        </div>

        <div className="flex flex-col gap-6">
          <Can permission="orders.update_status">
            {next.length > 0 && (
              <Panel title={t('moveThisOrder')}>
                <div className="flex flex-col gap-3">
                  <Textarea label={t('noteShownInHistory')} optional value={remarks} onChange={(e) => setRemarks(e.target.value)} maxLength={500} className="min-h-20" />
                  <div className="flex flex-wrap gap-2">
                    {next.map((s) => (
                      <Button key={s} pill variant={s === 'cancelled' ? 'danger' : 'primary'} size="sm" loading={busy} onClick={() => void run('status', { status: s, remarks: remarks.trim() || undefined }, `Marked ${L(ORDER_STATUS_LABELS[s]).toLowerCase()}`)}>
                        {s === 'cancelled' ? t('cancelOrder') : t('mark', { value: L(ORDER_STATUS_LABELS[s]).toLowerCase() })}
                      </Button>
                    ))}
                  </div>
                </div>
              </Panel>
            )}
          </Can>

          <PaymentPanel order={order} busy={busy} run={run} setFormError={setFormError} />
          <CustomerPanel order={order} />
        </div>
      </div>
    </>
  );
}
