import { useFormat } from '@/i18n/format';
import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { PAYMENT_METHOD_LABELS, type OrderDTO } from '@jan/shared';
import { Card } from './card';

export function OrderPayment({ payment }: { payment: OrderDTO['payment'] }) {
  const F = useFormat();
  const L = useLabel();
  const t = useTranslations('app.store.account.orders.orderId.components.orderPayment');
  return (
    <Card title={t('payment')}>
      <dl className="flex flex-col gap-2 text-[14px]">
        <div className="flex justify-between">
          <dt className="text-muted">{t('status')}</dt>
          <dd className="capitalize">{payment.status}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">{t('preferred')}</dt>
          <dd>{payment.preferredMethod ? L(PAYMENT_METHOD_LABELS[payment.preferredMethod]) : t('decideAtDelivery')}</dd>
        </div>
        {payment.method && (
          <div className="flex justify-between">
            <dt className="text-muted">{t('paidVia')}</dt>
            <dd>{L(PAYMENT_METHOD_LABELS[payment.method])}</dd>
          </div>
        )}
        {payment.confirmedAt && (
          <div className="flex justify-between">
            <dt className="text-muted">{t('received')}</dt>
            <dd>{F.dateTime(payment.confirmedAt)}</dd>
          </div>
        )}
      </dl>
    </Card>
  );
}
