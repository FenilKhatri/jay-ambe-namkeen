'use client';

import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import type { AuditLogDTO } from '@jan/shared';
import { DataTable, ErrorNote, PageHeader, Pagination, Panel, SearchInput, useAdminQuery, useListState, type Column, type Paged } from '@/components/admin/kit';
import { Badge } from '@/components/ui/misc';

export default function AdminAuditPage() {
  const F = useFormat();
  const t = useTranslations('app.admin.panel.audit.page');
  const { filters, page, setPage, set, params } = useListState<{ q: string }>({ q: '' });
  const { data, loading, error } = useAdminQuery<Paged<AuditLogDTO>>('/audit-logs', params);

  const columns: Column<AuditLogDTO>[] = [
    { key: 'w', header: t('when'), cell: (l) => <span className="whitespace-nowrap text-muted">{F.dateTime(l.createdAt)}</span> },
    {
      key: 'a',
      header: t('who'),
      cell: (l) => (
        <span>
          <span className="block font-medium">{l.actorName}</span>
          {l.actorEmail && <span className="text-[12.5px] text-muted">{l.actorEmail}</span>}
        </span>
      ),
    },
    { key: 'x', header: t('action'), cell: (l) => <Badge tone="herb">{l.action}</Badge> },
    { key: 's', header: t('whatHappened'), cell: (l) => <span className="text-ink-soft">{l.summary}</span>, className: 'min-w-[240px]' },
    { key: 'i', header: 'IP', cell: (l) => <span className="text-[12.5px] text-muted">{l.ip ?? '—'}</span> },
  ];

  return (
    <>
      <PageHeader title={t('audit')} accent="log" description={t('aPermanentRecordOfSensitive')} />
      <div className="mb-4">
        <SearchInput value={filters.q} onChange={(q) => set({ q })} placeholder={t('searchSummaryNameOrEmail')} />
      </div>
      <ErrorNote message={error} />
      <Panel flush>
        <DataTable columns={columns} rows={data?.items} rowKey={(l) => l.id} loading={loading} />
        {data && <Pagination page={page} totalPages={data.totalPages} total={data.total} onPage={setPage} />}
      </Panel>
    </>
  );
}
