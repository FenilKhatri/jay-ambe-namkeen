'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import type { FeedbackKind, OrderDTO } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { Rating } from '@/components/ui/misc';
import { Card } from './card';

export function OrderFeedback({ feedback, onRate }: { feedback: OrderDTO['feedback']; onRate: (kind: FeedbackKind) => void }) {
  const t = useTranslations('app.store.account.orders.orderId.components.orderFeedback');
  const L = useLabel();
  return (
    <Card title={t('howDidWeDo')}>
      <div className="grid gap-3 sm:grid-cols-3">
        {(['order', 'seller', 'delivery'] as const).map((k) => {
          const given = feedback[k];
          const label = { order: 'Overall order', seller: 'Seller & quality', delivery: 'Delivery' }[k];
          return (
            <div key={k} className="rounded-2xl border border-line p-4">
              <p className="text-[13px] text-muted">{L(label)}</p>
              {given ? (
                <Rating value={given.rating} className="mt-2" />
              ) : (
                <Button size="sm" variant="outline" className="mt-2" onClick={() => onRate(k)}>
                  {t('rate')}</Button>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
