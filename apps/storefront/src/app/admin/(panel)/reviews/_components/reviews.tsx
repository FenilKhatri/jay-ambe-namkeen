'use client';

import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import { Check, X } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { REVIEW_STATUSES, type ReviewDTO, type ReviewStatus } from '@jan/shared';
import { Can, ErrorNote, Pagination, Panel, SearchInput, useAdminQuery, useListState, type Paged } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { Switch, ToggleChip } from '@/components/ui/choice';
import { Badge, EmptyState, Rating } from '@/components/ui/misc';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';

const TONE = { pending: 'saffron', approved: 'success', rejected: 'danger' } as const;

export function Reviews() {
  const F = useFormat();
  const t = useTranslations('app.admin.panel.reviews.components.reviews');
  const { toast } = useToast();
  const { filters, page, setPage, set, params } = useListState<{ q: string; status: ReviewStatus | 'all' }>({ q: '', status: 'pending' });
  const { data, loading, error, reload } = useAdminQuery<Paged<ReviewDTO>>('/reviews', params);
  const [busyId, setBusyId] = useState<string | null>(null);

  const moderate = async (r: ReviewDTO, status: ReviewStatus, showOnHomepage?: boolean) => {
    setBusyId(r.id);
    try {
      await api(`/admin/reviews/${r.id}`, { method: 'PATCH', body: { status, showOnHomepage } });
      toast({ tone: 'success', title: t('review', { status }) });
      await reload();
    } catch (err) {
      toast({ tone: 'error', title: t('couldNotUpdate'), description: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={filters.q} onChange={(q) => set({ q })} placeholder={t('searchReviews')} />
        {(['all', ...REVIEW_STATUSES] as const).map((s) => (
          <ToggleChip key={s} pressed={filters.status === s} onClick={() => set({ status: s })}>
            {s === 'all' ? t('all') : s[0]!.toUpperCase() + s.slice(1)}
          </ToggleChip>
        ))}
      </div>
      <ErrorNote message={error} />
      <Panel flush>
        {loading && !data ? (
          <p className="p-5 text-muted">{t('loading')}</p>
        ) : !data || data.items.length === 0 ? (
          <div className="p-5">
            <EmptyState title={t('noReviewsHere')} description={t('newReviewsWaitHereFor')} />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {data.items.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 px-5 py-5">
                <div className="flex flex-wrap items-center gap-3">
                  {r.product && (
                    <span className="flex items-center gap-2">
                      <span className="relative size-9 overflow-hidden rounded-lg bg-cream">{r.product.image && <Image src={r.product.image.url} alt="" fill sizes="36px" className="object-cover" />}</span>
                      <span className="text-[14px] font-medium">{r.product.name}</span>
                    </span>
                  )}
                  <Rating value={r.rating} />
                  {r.status && <Badge tone={TONE[r.status]}>{r.status}</Badge>}
                  {r.verifiedPurchase && <Badge tone="herb">{t('verifiedBuyer')}</Badge>}
                </div>
                {r.title && <p className="font-serif text-[1.1rem]">{r.title}</p>}
                <p className="text-[14.5px] text-ink-soft">{r.body}</p>
                <p className="text-[12.5px] text-muted">
                  {r.authorName} · {F.dateTime(r.createdAt)}
                </p>
                <Can permission="reviews.moderate">
                  <div className="flex flex-wrap items-center gap-2">
                    {r.status !== 'approved' && (
                      <Button size="sm" pill loading={busyId === r.id} icon={<Check className="size-3.5" />} onClick={() => void moderate(r, 'approved')}>
                        {t('approve')}</Button>
                    )}
                    {r.status !== 'rejected' && (
                      <Button size="sm" pill variant="outline" loading={busyId === r.id} icon={<X className="size-3.5" />} onClick={() => void moderate(r, 'rejected', false)}>
                        {t('reject')}</Button>
                    )}
                    {r.status === 'approved' && <Switch label={t('showOnHomePage')} checked={Boolean(r.showOnHomepage)} onChange={(v) => void moderate(r, 'approved', v)} />}
                  </div>
                </Can>
              </li>
            ))}
          </ul>
        )}
        {data && <Pagination page={page} totalPages={data.totalPages} total={data.total} onPage={setPage} />}
      </Panel>
    </>
  );
}
