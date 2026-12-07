import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { OrderSummaryDTO } from '@jan/shared';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/account/status';
import { Panel, type Column } from '@/components/admin/kit';
import { Badge } from '@/components/ui/misc';
import { money } from '@/lib/format';

export interface Detail {
  customer: { id: string; name: string; email: string; phone: string | null; whatsapp: string | null; status: 'active' | 'suspended'; suspendedReason: string | null; emailVerified: boolean; googleLinked: boolean; createdAt: string; lastLoginAt: string | null };
  orders: OrderSummaryDTO[];
  stats: { orders: number; totalPaid: number; pendingPayment: number };
  tickets: { id: string; ticketNumber: string; subject: string; status: string; lastMessageAt: string }[];
  notifications: { total: number; unread: number };
}

export function useOrderColumns(): Column<OrderSummaryDTO>[] {
  const F = useFormat();
  return [
  {
    key: 'n',
    header: 'Order',
    cell: (o) => (
      <Link href={`/admin/orders/${o.id}`} className="font-medium text-herb underline underline-offset-4">
        {o.orderNumber}
      </Link>
    ),
  },
  { key: 'd', header: 'Placed', cell: (o) => <span className="text-muted">{F.dateTime(o.createdAt)}</span> },
  { key: 's', header: 'Status', cell: (o) => <OrderStatusBadge status={o.status} /> },
  { key: 'p', header: 'Payment', cell: (o) => <PaymentStatusBadge status={o.paymentStatus} /> },
  { key: 't', header: 'Total', align: 'right', cell: (o) => money(o.total) },
  ];
}

export function CustomerSide({ data }: { data: Detail }) {
  const F = useFormat();
  const tl = useTranslations('app.admin.panel.customers.id.components.customerPanels');
  const c = data.customer;
  const suspended = c.status === 'suspended';
  return (
    <div className="flex flex-col gap-6">
      <Panel title={tl('details')}>
        <dl className="flex flex-col gap-2 text-[14px]">
          {[
            [tl('phone'), c.phone ?? '—'],
            [tl('whatsapp'), c.whatsapp ?? '—'],
            [tl('emailVerified'), c.emailVerified ? tl('yes') : tl('no')],
            [tl('googleSignIn'), c.googleLinked ? tl('linked') : tl('no')],
            [tl('joined'), F.date(c.createdAt)],
            [tl('lastSeen'), c.lastLoginAt ? F.dateTime(c.lastLoginAt) : tl('never')],
            [tl('notifications'), tl('notificationsCount', { total: data.notifications.total, unread: data.notifications.unread })],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right">{v}</dd>
            </div>
          ))}
        </dl>
        {suspended && c.suspendedReason && <p className="mt-4 rounded-xl bg-terracotta-soft px-3 py-2.5 text-[13.5px] text-danger">{tl('suspended', { suspendedReason: c.suspendedReason })}</p>}
      </Panel>
      <Panel title={tl('supportConversations')}>
        {data.tickets.length === 0 ? (
          <p className="text-[14px] text-muted">{tl('noConversations')}</p>
        ) : (
          <ul className="flex flex-col gap-2.5 text-[14px]">
            {data.tickets.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3">
                <Link href={`/admin/support/${t.id}`} className="min-w-0 truncate text-herb underline underline-offset-4">
                  {t.ticketNumber} · {t.subject}
                </Link>
                <Badge tone={t.status === 'resolved' ? 'success' : 'saffron'}>{t.status}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
