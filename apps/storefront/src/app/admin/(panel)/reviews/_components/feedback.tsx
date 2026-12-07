'use client';

import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import { ErrorNote, Pagination, Panel, useAdminQuery, useListState, type Paged } from '@/components/admin/kit';
import { ToggleChip } from '@/components/ui/choice';
import { Badge, EmptyState, Rating } from '@/components/ui/misc';

interface FeedbackRow {
  id: string;
  kind: 'order' | 'seller' | 'delivery';
  rating: number;
  comment: string | null;
  orderNumber: string;
  customerName: string;
  createdAt: string;
}
interface FeedbackList extends Paged<FeedbackRow> {
  summary: Record<string, { average: number; count: number }>;
}

export function Feedback() {
  const F = useFormat();
  const t = useTranslations('app.admin.panel.reviews.components.feedback');
  const { filters, page, setPage, set, params } = useListState<{ kind: 'order' | 'seller' | 'delivery' | 'all' }>({ kind: 'all' });
  const { data, loading, error } = useAdminQuery<FeedbackList>('/feedback', params);
  return (
    <>
      {data && (
        <div className="mb-4 flex flex-wrap gap-3">
          {Object.entries(data.summary).map(([kind, s]) => (
            <div key={kind} className="rounded-2xl border border-line bg-paper px-4 py-3">
              <p className="text-[12.5px] capitalize text-muted">{t('feedback', { kind })}</p>
              <p className="font-serif text-[1.5rem] leading-none">
                {s.average.toFixed(1)} <span className="text-[13px] text-muted">/ 5 · {s.count}</span>
              </p>
            </div>
          ))}
        </div>
      )}
      <div className="mb-4 flex flex-wrap gap-2">
        {(['all', 'order', 'seller', 'delivery'] as const).map((k) => (
          <ToggleChip key={k} pressed={filters.kind === k} onClick={() => set({ kind: k })}>
            {k === 'all' ? t('all') : k[0]!.toUpperCase() + k.slice(1)}
          </ToggleChip>
        ))}
      </div>
      <ErrorNote message={error} />
      <Panel flush>
        {loading && !data ? (
          <p className="p-5 text-muted">{t('loading')}</p>
        ) : !data || data.items.length === 0 ? (
          <div className="p-5">
            <EmptyState title={t('noFeedbackYet')} />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {data.items.map((f) => (
              <li key={f.id} className="flex flex-col gap-1.5 px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Rating value={f.rating} />
                  <Badge tone="neutral">{f.kind}</Badge>
                  <span className="text-[13px] text-muted">
                    {f.orderNumber} · {f.customerName} · {F.dateTime(f.createdAt)}
                  </span>
                </div>
                {f.comment && <p className="text-[14.5px] text-ink-soft">{f.comment}</p>}
              </li>
            ))}
          </ul>
        )}
        {data && <Pagination page={page} totalPages={data.totalPages} total={data.total} onPage={setPage} />}
      </Panel>
    </>
  );
}
