'use client';

import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Can, DataTable, ErrorNote, PageHeader, Pagination, Panel, useAdminQuery, useConfirm, useListState, type Paged } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { useCouponColumns } from './_components/columns';
import { CouponDialog } from './_components/coupon-dialog';
import { blank, toBody, toForm, type Coupon, type Form } from './_components/coupon-form';

export default function AdminCouponsPage() {
  const t = useTranslations('app.admin.panel.coupons.page');
  const { toast } = useToast();
  const { page, setPage, params } = useListState<Record<string, never>>({});
  const { data, loading, error, reload } = useAdminQuery<Paged<Coupon>>('/coupons', params);
  const [editing, setEditing] = useState<Coupon | 'new' | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const patch = (p: Partial<Form>) => setForm((f) => ({ ...f, ...p }));

  const open = (c: Coupon | 'new') => {
    setEditing(c);
    setFormError(null);
    setForm(toForm(c));
  };

  const save = async () => {
    setBusy(true);
    setFormError(null);
    const body = toBody(form);
    try {
      if (editing === 'new') await api('/admin/coupons', { method: 'POST', body });
      else if (editing) await api(`/admin/coupons/${editing.id}`, { method: 'PUT', body });
      toast({ tone: 'success', title: t('couponSaved') });
      setEditing(null);
      await reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c: Coupon) => {
    try {
      await api(`/admin/coupons/${c.id}`, { method: 'DELETE' });
      toast({ tone: 'success', title: t('couponDeleted') });
      await reload();
    } catch (err) {
      toast({ tone: 'error', title: t('couldNotDelete'), description: errorMessage(err) });
    }
  };

  const { ask, dialog } = useConfirm();
  const columns = useCouponColumns(open, (c) => ask(t('deleteCoupon', { code: c.code }), () => remove(c)));

  return (
    <>
      <PageHeader
        title={t('discount')}
        accent="coupons"
        description={t('codesCustomersEnterInThe')}
        actions={
          <Can permission="coupons.manage">
            <Button pill icon={<Plus className="size-4" />} onClick={() => open('new')}>
              {t('newCoupon')}</Button>
          </Can>
        }
      />
      <ErrorNote message={error} />
      <Panel flush>
        <DataTable columns={columns} rows={data?.items} rowKey={(c) => c.id} loading={loading} />
        {data && <Pagination page={page} totalPages={data.totalPages} total={data.total} onPage={setPage} />}
      </Panel>

      {dialog}
      <CouponDialog open={editing !== null} isNew={editing === 'new'} form={form} patch={patch} busy={busy} formError={formError} onClose={() => setEditing(null)} onSave={() => void save()} />
    </>
  );
}
