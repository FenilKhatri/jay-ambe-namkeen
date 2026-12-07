import { useFormat } from '@/i18n/format';
import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { RETURN_REASON_LABELS, type OrderDTO } from '@jan/shared';
import { Badge } from '@/components/ui/misc';
import { Card } from './card';

export function OrderReturns({ returns }: { returns: OrderDTO['returns'] }) {
  const F = useFormat();
  const L = useLabel();
  const t = useTranslations('app.store.account.orders.orderId.components.orderReturns');
  return (
    <Card title={t('returnsReplacements')}>
      <ul className="flex flex-col gap-4">
        {returns.map((r) => (
          <li key={r.id} className="rounded-2xl border border-line p-4 text-[14px]">
            <div className="flex items-center justify-between">
              <span className="font-medium capitalize">{r.kind}</span>
              <Badge tone={r.status === 'completed' ? 'success' : r.status === 'rejected' ? 'neutral' : 'saffron'}>{r.status}</Badge>
            </div>
            <p className="mt-1 text-muted">
              {L(RETURN_REASON_LABELS[r.reason])} · {F.date(r.createdAt)}
            </p>
            <p className="mt-2 text-ink-soft">{r.details}</p>
            {r.resolutionNote && <p className="mt-2 border-t border-line pt-2">{t('ourResponse', { resolutionNote: r.resolutionNote })}</p>}
          </li>
        ))}
      </ul>
    </Card>
  );
}
