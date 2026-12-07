'use client';

import { useFormat } from '@/i18n/format';
import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { SUPPORT_CATEGORY_LABELS, SUPPORT_STATUSES, type SupportStatus, type TicketDTO } from '@jan/shared';
import { DataTable, ErrorNote, PageHeader, Pagination, Panel, SearchInput, useAdminQuery, useListState, type Column, type Paged } from '@/components/admin/kit';
import { ToggleChip } from '@/components/ui/choice';
import { Badge } from '@/components/ui/misc';

const TICKET_TONE = { open: 'saffron', pending: 'herb', resolved: 'success' } as const;
const PRIORITY_TONE = { low: 'neutral', normal: 'neutral', high: 'saffron', urgent: 'danger' } as const;

type Filters = { q: string; status: SupportStatus | 'all'; assigned: 'me' | 'unassigned' | 'all' };

export default function AdminSupportPage() {
  const F = useFormat();
  const L = useLabel();
  const tl = useTranslations('app.admin.panel.support.page');
  const router = useRouter();
  const { filters, page, setPage, set, params } = useListState<Filters>({ q: '', status: 'open', assigned: 'all' });
  const { data, loading, error } = useAdminQuery<Paged<TicketDTO>>('/support/tickets', params);

  const columns: Column<TicketDTO>[] = [
    {
      key: 's',
      header: tl('conversation'),
      cell: (t) => (
        <span className="block min-w-0">
          <span className="flex items-center gap-2">
            <span className="font-medium">{t.subject}</span>
            {t.unreadCount > 0 && <span className="rounded-full bg-terracotta px-1.5 text-[11px] font-semibold text-paper">{t.unreadCount}</span>}
          </span>
          <span className="line-clamp-1 text-[12.5px] text-muted">{t.lastMessagePreview}</span>
        </span>
      ),
      className: 'max-w-[340px]',
    },
    { key: 'c', header: tl('customer'), cell: (t) => t.customer?.name ?? '—' },
    { key: 'k', header: tl('topic'), cell: (t) => <span className="text-muted">{L(SUPPORT_CATEGORY_LABELS[t.category])}</span> },
    { key: 'p', header: tl('priority'), cell: (t) => <Badge tone={PRIORITY_TONE[t.priority]}>{t.priority}</Badge> },
    { key: 't', header: tl('status'), cell: (t) => <Badge tone={TICKET_TONE[t.status]}>{t.status}</Badge> },
    { key: 'a', header: tl('assigned'), cell: (t) => <span className="text-muted">{t.assignee?.name ?? tl('unassigned')}</span> },
    { key: 'w', header: tl('updated'), cell: (t) => <span className="text-muted">{F.ago(t.lastMessageAt)}</span> },
  ];

  return (
    <>
      <PageHeader title={tl('customer')} accent="support" description={tl('conversationsStartedFromCustomerAccounts')} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={filters.q} onChange={(q) => set({ q })} placeholder={tl('subjectTicketNoOrCustomer')} />
        {(['all', ...SUPPORT_STATUSES] as const).map((s) => (
          <ToggleChip key={s} pressed={filters.status === s} onClick={() => set({ status: s })}>
            {s === 'all' ? tl('all') : s[0]!.toUpperCase() + s.slice(1)}
          </ToggleChip>
        ))}
        <ToggleChip pressed={filters.assigned === 'unassigned'} onClick={() => set({ assigned: filters.assigned === 'unassigned' ? 'all' : 'unassigned' })}>
          {tl('unassigned')}</ToggleChip>
        <ToggleChip pressed={filters.assigned === 'me'} onClick={() => set({ assigned: filters.assigned === 'me' ? 'all' : 'me' })}>
          {tl('mine')}</ToggleChip>
      </div>
      <ErrorNote message={error} />
      <Panel flush>
        <DataTable columns={columns} rows={data?.items} rowKey={(t) => t.id} loading={loading} onRowClick={(t) => router.push(`/admin/support/${t.id}`)} />
        {data && <Pagination page={page} totalPages={data.totalPages} total={data.total} onPage={setPage} />}
      </Panel>
    </>
  );
}
