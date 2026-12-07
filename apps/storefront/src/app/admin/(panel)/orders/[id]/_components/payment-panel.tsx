'use client';

import { useFormat } from '@/i18n/format';
import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PAYMENT_METHOD_LABELS, PAYMENT_METHODS, type OrderDTO, type PaymentMethod } from '@jan/shared';
import { Can, Panel } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { RadioGroup } from '@/components/ui/choice';
import { Input } from '@/components/ui/field';
import { money } from '@/lib/format';

export function PaymentPanel({
  order,
  busy,
  run,
  setFormError,
}: {
  order: OrderDTO;
  busy: boolean;
  run: (path: string, body: unknown, done: string) => Promise<void>;
  setFormError: (e: string | null) => void;
}) {
  const F = useFormat();
  const L = useLabel();
  const t = useTranslations('app.admin.panel.orders.id.components.paymentPanel');
  const [method, setMethod] = useState<PaymentMethod>('upi_qr');
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const total = order.pricing.total;

  return (
    <Panel title={t('payment')}>
      {order.payment.status === 'paid' ? (
        <dl className="flex flex-col gap-2 text-[14px]">
          <div className="flex justify-between">
            <dt className="text-muted">{t('method')}</dt>
            <dd>{order.payment.method ? L(PAYMENT_METHOD_LABELS[order.payment.method]) : '—'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">{t('received')}</dt>
            <dd>{order.payment.amountReceived !== null ? money(order.payment.amountReceived) : '—'}</dd>
          </div>
          {order.payment.reference && (
            <div className="flex justify-between">
              <dt className="text-muted">{t('reference')}</dt>
              <dd>{order.payment.reference}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-muted">{t('confirmed')}</dt>
            <dd>
              {order.payment.confirmedAt ? F.dateTime(order.payment.confirmedAt) : '—'}
              {order.payment.confirmedByName && ` · ${order.payment.confirmedByName}`}
            </dd>
          </div>
        </dl>
      ) : (
        <Can permission="payments.confirm">
          <div className="flex flex-col gap-4">
            <p className="text-[13.5px] text-muted">{t('customerPrefersRecordWhatYou', { value: order.payment.preferredMethod ? L(PAYMENT_METHOD_LABELS[order.payment.preferredMethod]) : t('decidingAtDelivery') })}</p>
            <RadioGroup<PaymentMethod> name="pay-method" legend={t('collectedBy')} hideLegend variant="chip" value={method} onChange={setMethod} options={PAYMENT_METHODS.map((m) => ({ value: m, label: L(PAYMENT_METHOD_LABELS[m]) }))} />
            <Input label={t('amountReceived')} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={(total / 100).toFixed(2)} />
            <Input label={t('referenceUpiId')} optional value={reference} onChange={(e) => setReference(e.target.value)} maxLength={80} />
            <Button
              pill
              loading={busy}
              onClick={() => {
                const rupees = Number(amount || total / 100);
                if (!Number.isFinite(rupees) || rupees <= 0) return setFormError(t('enterTheAmountYouReceived'));
                void run('payment', { method, amountReceived: Math.round(rupees * 100), reference: reference.trim() || undefined }, t('paymentRecorded'));
              }}
            >
              {t('confirmPaymentReceived')}</Button>
          </div>
        </Can>
      )}
    </Panel>
  );
}
