import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, type OrderStatus, type PaymentStatus } from '@jan/shared';
import { Badge } from '@/components/ui/misc';

const ORDER_TONE: Record<OrderStatus, Parameters<typeof Badge>[0]['tone']> = {
  new: 'saffron',
  confirmed: 'herb',
  processing: 'herb',
  packed: 'herb',
  out_for_delivery: 'saffron',
  delivered: 'success',
  cancelled: 'neutral',
  return_requested: 'terracotta',
  replacement_requested: 'terracotta',
  returned: 'neutral',
  replaced: 'neutral',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const L = useLabel();
  return <Badge tone={ORDER_TONE[status]}>{L(ORDER_STATUS_LABELS[status])}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const L = useLabel();
  const t = useTranslations('components.account.status');
  return <Badge tone={status === 'paid' ? 'success' : status === 'pending' ? 'saffron' : 'neutral'}>{t('payment', { value: L(PAYMENT_STATUS_LABELS[status]).toLowerCase() })}</Badge>;
}
