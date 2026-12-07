'use client';

import { useFormat } from '@/i18n/format';
import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { ORDER_STATUS_LABELS, ORDER_STATUSES, type OrderStatus, type OrderSummaryDTO } from '@jan/shared';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/account/status';
import { DataTable, ErrorNote, PageHeader, Pagination, Panel, SearchInput, useAdminQuery, useListState, type Column, type Paged } from '@/components/admin/kit';
import { Dropdown } from '@/components/ui/dropdown';
import { ToggleChip } from '@/components/ui/choice';
import { money } from '@/lib/format';

type Filters = { q: string; status: OrderStatus | 'all'; payment: 'pending' | 'paid' | 'all' };

export default function AdminOrdersPage() {
  const F = useFormat();
  const L = useLabel();
  const t = useTranslations('app.admin.panel.orders.page');
  const router = useRouter();
  const { filters, page, setPage, set, params } = useListState<Filters>({ q: '', status: 'all', payment: 'all' });
  const { data, loading, error } = useAdminQuery<Paged<OrderSummaryDTO>>('/orders', params);

  const columns: Column<OrderSummaryDTO>[] = [
    { key: 'n', header: t('order'), cell: (o) => <span className="font-medium">{o.orderNumber}</span> },
    { key: 'd', header: t('placed'), cell: (o) => <span className="text-muted">{F.dateTime(o.createdAt)}</span> },
    {
      key: 'c',
      header: t('customer'),
      cell: (o) => (
        <span>
          {o.customer?.name ?? '—'}
          {o.customer?.phone && <span className="block text-[12.5px] text-muted">{o.customer.phone}</span>}
        </span>
      ),
    },
    {
      key: 'i',
      header: t('items'),
      cell: (o) => (
        <span className="text-muted">
          {o.itemCount} · {o.firstItemName}
        </span>
      ),
      className: 'max-w-[220px] truncate',
    },
    { key: 's', header: t('status'), cell: (o) => <OrderStatusBadge status={o.status} /> },
    { key: 'p', header: t('payment'), cell: (o) => <PaymentStatusBadge status={o.paymentStatus} /> },
    { key: 't', header: t('total'), align: 'right', cell: (o) => money(o.total) },
  ];

  return (
    <>
      <PageHeader title={t('customer')} accent="orders" description={t('confirmPackAndDeliverThen')} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={filters.q} onChange={(q) => set({ q })} placeholder={t('orderNoNameOrPhone')} />
        <Dropdown<OrderStatus | 'all'>
          ariaLabel="Filter by status"
          size="sm"
          appearance="inline"
          value={filters.status}
          onChange={(status) => set({ status })}
          options={[{ value: 'all', label: t('allStatuses') }, ...ORDER_STATUSES.map((s) => ({ value: s, label: L(ORDER_STATUS_LABELS[s]) }))]}
        />
        <div className="flex gap-2">
          {(['all', 'pending', 'paid'] as const).map((p) => (
            <ToggleChip key={p} pressed={filters.payment === p} onClick={() => set({ payment: p })}>
              {p === 'all' ? t('anyPayment') : p === 'pending' ? t('unpaid') : t('paid')}
            </ToggleChip>
          ))}
        </div>
      </div>
      <ErrorNote message={error} />
      <Panel flush>
        <DataTable columns={columns} rows={data?.items} rowKey={(o) => o.id} loading={loading} onRowClick={(o) => router.push(`/admin/orders/${o.id}`)} />
        {data && <Pagination page={page} totalPages={data.totalPages} total={data.total} onPage={setPage} />}
      </Panel>
    </>
  );
}
