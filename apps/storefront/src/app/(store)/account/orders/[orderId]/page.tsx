'use client';

import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import { CheckCircle2, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import type { FeedbackKind, ReturnKind } from '@jan/shared';
import { CancelOrderDialog, FeedbackDialog, InstructionsDialog, ReturnDialog } from '@/components/account/order-actions';
import { OrderTimeline } from '@/components/account/order-timeline';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/account/status';
import { PricingSummary } from '@/components/checkout/order-summary';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/misc';
import { Skeleton } from '@/components/ui/spinner';
import { Card } from './_components/card';
import { OrderAddress } from './_components/order-address';
import { OrderFeedback } from './_components/order-feedback';
import { OrderItems } from './_components/order-items';
import { OrderPayment } from './_components/order-payment';
import { OrderReturns } from './_components/order-returns';
import { useOrder } from './_components/use-order';

export default function OrderDetailPage() {
  const F = useFormat();
  const t = useTranslations('app.store.account.orders.orderId.page');
  const { orderId } = useParams<{ orderId: string }>();
  const justPlaced = useSearchParams().get('placed') === '1';
  const { order, setOrder, missing, reordering, reorder } = useOrder(orderId);
  const [dialog, setDialog] = useState<'cancel' | 'instructions' | null>(null);
  const [feedbackKind, setFeedbackKind] = useState<FeedbackKind | null>(null);
  const [returnKind, setReturnKind] = useState<ReturnKind | null>(null);

  if (missing) return <EmptyState title={t('orderNotFound')} description={t('thisOrderDoesnTExist')} />;
  if (!order) return <Skeleton className="h-[600px] w-full" />;

  const delivered = ['delivered', 'return_requested', 'replacement_requested', 'returned', 'replaced'].includes(order.status);
  const canReturn = order.status === 'delivered' && order.returnEligibleUntil && new Date(order.returnEligibleUntil) > new Date() && order.returns.every((r) => r.status === 'rejected');
  const canEditInstructions = ['new', 'confirmed', 'processing'].includes(order.status);

  return (
    <div className="flex flex-col gap-6">
      <title>{t('jayAmbeNamkeen', { orderNumber: order.orderNumber })}</title>
      {justPlaced && (
        <div role="status" className="flex items-start gap-4 rounded-2xl border border-herb/30 bg-herb-soft/60 p-5">
          <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-herb" />
          <div>
            <p className="font-serif text-2xl">{t('thankYouYourOrderIs')}</p>
            <p className="mt-1 text-[14px] text-ink-soft">{t('weLlConfirmItShortly')}</p>
          </div>
        </div>
      )}

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/account/orders" className="text-[13px] text-muted hover:text-ink">
            {t('allOrders')}</Link>
          <h1 className="mt-2 text-4xl">{order.orderNumber}</h1>
          <p className="mt-1 text-[14px] text-muted">{t('placed', { dateTime: F.dateTime(order.createdAt) })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.payment.status} />
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-6">
          <Card title={t('progress')}>
            <OrderTimeline order={order} />
            {order.cancelReason && <p className="mt-4 text-[14px] text-muted">{t('cancellationReason', { cancelReason: order.cancelReason })}</p>}
          </Card>

          <OrderItems order={order} delivered={delivered} reordering={reordering} onReorder={reorder} />

          {order.returns.length > 0 && <OrderReturns returns={order.returns} />}

          {delivered && <OrderFeedback feedback={order.feedback} onRate={setFeedbackKind} />}
        </div>

        <aside className="flex flex-col gap-6">
          <Card title={t('summary')}>
            <PricingSummary pricing={order.pricing} couponCode={order.coupon?.code} />
          </Card>
          <OrderPayment payment={order.payment} />
          <OrderAddress address={order.address} />
          <Card title={t('instructions')} action={canEditInstructions ? <Button size="sm" variant="ghost" onClick={() => setDialog('instructions')}>{t('edit')}</Button> : undefined}>
            <p className="whitespace-pre-line text-[14px] text-ink-soft">{order.instructions ?? t('noSpecialInstructions')}</p>
          </Card>
          <div className="flex flex-col gap-2">
            <Link href={`/account/support?order=${order.id}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-line-strong text-sm hover:border-ink">
              <MessageCircle className="size-4" />  {t('getHelpWithThisOrder')}</Link>
            {canReturn && (
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={() => setReturnKind('replacement')}>
                  {t('replacement')}</Button>
                <Button variant="outline" onClick={() => setReturnKind('return')}>
                  {t('return')}</Button>
              </div>
            )}
            {canReturn && order.returnEligibleUntil && <p className="text-center text-[12px] text-muted">{t('returnWindowOpenUntil', { dateTime: F.dateTime(order.returnEligibleUntil) })}</p>}
            {order.canCancel && (
              <Button variant="ghost" className="text-danger" onClick={() => setDialog('cancel')}>
                {t('cancelOrder')}</Button>
            )}
          </div>
        </aside>
      </div>

      <CancelOrderDialog order={order} open={dialog === 'cancel'} onClose={() => setDialog(null)} onDone={setOrder} />
      {dialog === 'instructions' && <InstructionsDialog order={order} open onClose={() => setDialog(null)} onDone={setOrder} />}
      <FeedbackDialog order={order} kind={feedbackKind} onClose={() => setFeedbackKind(null)} onDone={setOrder} />
      <ReturnDialog order={order} kind={returnKind} onClose={() => setReturnKind(null)} onDone={setOrder} />
    </div>
  );
}
