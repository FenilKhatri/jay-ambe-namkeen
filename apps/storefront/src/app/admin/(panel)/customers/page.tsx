'use client';

import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { DataTable, ErrorNote, PageHeader, Pagination, Panel, SearchInput, useAdminQuery, useListState, type Column, type Paged } from '@/components/admin/kit';
import { ToggleChip } from '@/components/ui/choice';
import { Badge } from '@/components/ui/misc';
import { money } from '@/lib/format';

interface Row {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: 'active' | 'suspended';
  emailVerified: boolean;
  googleLinked: boolean;
  orders: number;
  totalPaid: number;
  createdAt: string;
  lastLoginAt: string | null;
}

export default function AdminCustomersPage() {
  const F = useFormat();
  const t = useTranslations('app.admin.panel.customers.page');
  const router = useRouter();
  const { filters, page, setPage, set, params } = useListState<{ q: string; status: 'active' | 'suspended' | 'all' }>({ q: '', status: 'all' });
  const { data, loading, error } = useAdminQuery<Paged<Row>>('/customers', params);

  const columns: Column<Row>[] = [
    {
      key: 'n',
      header: t('customer'),
      cell: (c) => (
        <span>
          <span className="block font-medium">{c.name}</span>
          <span className="text-[12.5px] text-muted">{c.email}</span>
        </span>
      ),
    },
    { key: 'p', header: t('phone'), cell: (c) => <span className="text-muted">{c.phone ?? '—'}</span> },
    { key: 'o', header: t('orders'), cell: (c) => c.orders },
    { key: 't', header: t('paidSoFar'), cell: (c) => money(c.totalPaid) },
    { key: 'j', header: t('joined'), cell: (c) => <span className="text-muted">{F.date(c.createdAt)}</span> },
    { key: 'l', header: t('lastSeen'), cell: (c) => <span className="text-muted">{c.lastLoginAt ? F.ago(c.lastLoginAt) : t('never')}</span> },
    { key: 's', header: t('status'), cell: (c) => <Badge tone={c.status === 'active' ? 'success' : 'danger'}>{c.status}</Badge> },
  ];

  return (
    <>
      <PageHeader title={t('your')} accent="customers" description={t('everyoneWhoHasCreatedAn')} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={filters.q} onChange={(q) => set({ q })} placeholder={t('nameEmailOrPhone')} />
        {(['all', 'active', 'suspended'] as const).map((s) => (
          <ToggleChip key={s} pressed={filters.status === s} onClick={() => set({ status: s })}>
            {s === 'all' ? t('everyone') : s[0]!.toUpperCase() + s.slice(1)}
          </ToggleChip>
        ))}
      </div>
      <ErrorNote message={error} />
      <Panel flush>
        <DataTable columns={columns} rows={data?.items} rowKey={(c) => c.id} loading={loading} onRowClick={(c) => router.push(`/admin/customers/${c.id}`)} />
        {data && <Pagination page={page} totalPages={data.totalPages} total={data.total} onPage={setPage} />}
      </Panel>
    </>
  );
}
