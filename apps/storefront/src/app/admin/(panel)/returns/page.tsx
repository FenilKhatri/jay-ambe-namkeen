'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { RETURN_STATUSES, type ReturnRequestDTO, type ReturnStatus } from '@jan/shared';
import { ErrorNote, PageHeader, Pagination, Panel, useAdminQuery, useListState, type Paged } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { Checkbox, ToggleChip } from '@/components/ui/choice';
import { Dialog } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/field';
import { EmptyState } from '@/components/ui/misc';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { ReturnRow } from './_components/return-row';

export default function AdminReturnsPage() {
  const t = useTranslations('app.admin.panel.returns.page');
  const { toast } = useToast();
  const { filters, page, setPage, set, params } = useListState<{ status: ReturnStatus | 'all' }>({ status: 'requested' });
  const { data, loading, error, reload } = useAdminQuery<Paged<ReturnRequestDTO>>('/returns', params);
  const [target, setTarget] = useState<ReturnRequestDTO | null>(null);
  const [note, setNote] = useState('');
  const [restock, setRestock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const decide = async (status: Exclude<ReturnStatus, 'requested'>) => {
    if (!target) return;
    setBusy(true);
    setFormError(null);
    try {
      await api(`/admin/returns/${target.id}/decision`, { method: 'POST', body: { status, resolutionNote: note.trim() || undefined, restock } });
      toast({ tone: 'success', title: t('request', { status }) });
      setTarget(null);
      setNote('');
      setRestock(false);
      await reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title={t('returns')} accent="replacements" description={t('reviewCustomerRequestsApproveOr')} />
      <div className="mb-4 flex flex-wrap gap-2">
        {(['all', ...RETURN_STATUSES] as const).map((s) => (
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
            <EmptyState title={t('noRequestsHere')} description={t('returnAndReplacementRequestsAppear')} />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {data.items.map((r) => (
              <ReturnRow key={r.id} r={r} onDecide={() => setTarget(r)} />
            ))}
          </ul>
        )}
        {data && <Pagination page={page} totalPages={data.totalPages} total={data.total} onPage={setPage} />}
      </Panel>

      <Dialog open={target !== null} onClose={() => setTarget(null)} title={target ? `${target.kind === 'return' ? 'Return' : 'Replacement'} · ${target.orderNumber}` : ''}>
        <div className="flex flex-col gap-4">
          <Textarea label={t('noteToTheCustomer')} optional value={note} onChange={(e) => setNote(e.target.value)} maxLength={800} className="min-h-24" />
          <Checkbox label={t('putTheItemsBackInto')} description={t('onlyWhenThePacksAre')} checked={restock} onChange={(e) => setRestock(e.target.checked)} />
          <ErrorNote message={formError} />
          <div className="flex flex-wrap justify-end gap-2">
            {target?.status === 'requested' ? (
              <>
                <Button pill variant="danger" loading={busy} onClick={() => void decide('rejected')}>
                  {t('decline')}</Button>
                <Button pill loading={busy} onClick={() => void decide('approved')}>
                  {t('approve')}</Button>
              </>
            ) : (
              <Button pill loading={busy} onClick={() => void decide('completed')}>
                {t('markCompleted')}</Button>
            )}
          </div>
        </div>
      </Dialog>
    </>
  );
}
