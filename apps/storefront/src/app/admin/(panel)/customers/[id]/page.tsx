'use client';

import { useTranslations } from 'next-intl';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { Can, DataTable, ErrorNote, PageHeader, Panel, StatCard, useAdminQuery } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/field';
import { Badge } from '@/components/ui/misc';
import { Skeleton } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { money } from '@/lib/format';
import { CustomerSide, useOrderColumns, type Detail } from './_components/customer-panels';

export default function AdminCustomerPage() {
  const t = useTranslations('app.admin.panel.customers.id.page');
  const orderColumns = useOrderColumns();
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { data, loading, error, reload } = useAdminQuery<Detail>(`/customers/${id}`);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (loading && !data) return <Skeleton className="h-96 w-full rounded-2xl" />;
  if (!data) return <ErrorNote message={error ?? t('customerNotFound')} />;
  const { customer: c, stats } = data;
  const suspended = c.status === 'suspended';

  const setStatus = async () => {
    setBusy(true);
    setFormError(null);
    try {
      await api(`/admin/customers/${id}/status`, { method: 'POST', body: { status: suspended ? 'active' : 'suspended', reason: reason.trim() || undefined } });
      toast({ tone: 'success', title: suspended ? t('accountReactivated') : t('accountSuspended') });
      setOpen(false);
      setReason('');
      await reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Link href="/admin/customers" className="mb-4 inline-flex items-center gap-2 text-[13px] text-muted hover:text-herb">
        <ArrowLeft className="size-4" />  {t('allCustomers')}</Link>
      <PageHeader
        title={t('customer')}
        accent={c.name}
        description={c.email}
        actions={
          <>
            <Badge tone={suspended ? 'danger' : 'success'}>{c.status}</Badge>
            <Can permission="customers.suspend">
              <Button pill size="sm" variant={suspended ? 'primary' : 'danger'} onClick={() => setOpen(true)}>
                {suspended ? t('reactivate') : t('suspend')}
              </Button>
            </Can>
          </>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1">
        <StatCard label={t('orders')} value={stats.orders} />
        <StatCard label={t('paidSoFar')} value={money(stats.totalPaid)} tone="gold" />
        <StatCard label={t('awaitingPayment')} value={money(stats.pendingPayment)} tone="terracotta" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title={t('orders')} flush>
          <DataTable columns={orderColumns} rows={data.orders} rowKey={(o) => o.id} />
        </Panel>
        <CustomerSide data={data} />
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} title={suspended ? t('reactivateThisAccount') : t('suspendThisAccount')} size="sm">
        <div className="flex flex-col gap-4">
          <p className="text-[14px] text-ink-soft">{suspended ? t('theyWillBeAbleTo') : t('theyAreSignedOutImmediately')}</p>
          {!suspended && <Textarea label={t('reasonKeptInTheAudit')} optional value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} className="min-h-20" />}
          <ErrorNote message={formError} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" pill onClick={() => setOpen(false)}>
              {t('cancel')}</Button>
            <Button variant={suspended ? 'primary' : 'danger'} pill loading={busy} onClick={() => void setStatus()}>
              {suspended ? t('reactivate') : t('suspend')}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
