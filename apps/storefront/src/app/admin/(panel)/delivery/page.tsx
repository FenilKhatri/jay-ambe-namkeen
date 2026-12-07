'use client';

import { useTranslations } from 'next-intl';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DataTable, ErrorNote, PageHeader, Panel, useAdminQuery, useConfirm, type Column } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/choice';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/field';
import { Badge } from '@/components/ui/misc';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { money } from '@/lib/format';
import { paise, type Area } from './_components/area';
import { DeliverySettings } from './_components/delivery-settings';

export default function AdminDeliveryPage() {
  const t = useTranslations('app.admin.panel.delivery.page');
  const { toast } = useToast();
  const { data, loading, error, reload } = useAdminQuery<{ items: Area[] }>('/service-areas');
  const [editing, setEditing] = useState<Area | 'new' | null>(null);
  const [pincode, setPincode] = useState('');
  const [locality, setLocality] = useState('');
  const [city, setCity] = useState('');
  const [override, setOverride] = useState('');
  const [notes, setNotes] = useState('');
  const [isActive, setActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { ask, dialog } = useConfirm();

  const open = (a: Area | 'new') => {
    setEditing(a);
    setFormError(null);
    setPincode(a === 'new' ? '' : a.pincode);
    setLocality(a === 'new' ? '' : a.locality);
    setCity(a === 'new' ? (data?.items[0]?.city ?? '') : a.city);
    setOverride(a === 'new' || a.deliveryChargeOverride === null ? '' : String(a.deliveryChargeOverride / 100));
    setNotes(a === 'new' ? '' : (a.notes ?? ''));
    setActive(a === 'new' ? true : a.isActive);
  };

  const save = async () => {
    setBusy(true);
    setFormError(null);
    const body = { pincode: pincode.trim(), locality: locality.trim(), city: city.trim(), isActive, deliveryChargeOverride: override.trim() ? paise(override) : null, notes: notes.trim() || undefined };
    try {
      if (editing === 'new') await api('/admin/service-areas', { method: 'POST', body });
      else if (editing) await api(`/admin/service-areas/${editing.id}`, { method: 'PUT', body });
      toast({ tone: 'success', title: t('areaSaved') });
      setEditing(null);
      await reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (a: Area) => {
    try {
      await api(`/admin/service-areas/${a.id}`, { method: 'DELETE' });
      toast({ tone: 'success', title: t('areaRemoved') });
      await reload();
    } catch (err) {
      toast({ tone: 'error', title: t('couldNotRemove'), description: errorMessage(err) });
    }
  };

  const columns: Column<Area>[] = [
    { key: 'p', header: t('pinCode'), cell: (a) => <span className="font-medium tabular-nums">{a.pincode}</span> },
    { key: 'l', header: t('locality'), cell: (a) => a.locality },
    { key: 'c', header: t('city'), cell: (a) => a.city },
    { key: 'o', header: t('charge'), cell: (a) => (a.deliveryChargeOverride === null ? <span className="text-muted">{t('default')}</span> : money(a.deliveryChargeOverride)) },
    { key: 's', header: t('status'), cell: (a) => <Badge tone={a.isActive ? 'success' : 'neutral'}>{a.isActive ? t('delivering') : t('paused')}</Badge> },
    {
      key: 'a',
      header: '',
      align: 'right',
      cell: (a) => (
        <span className="inline-flex gap-1">
          <button type="button" aria-label={t('edit', { locality: a.locality })} onClick={() => open(a)} className="inline-flex size-9 items-center justify-center rounded-full text-ink-soft hover:bg-cream hover:text-herb">
            <Pencil className="size-4" />
          </button>
          <button type="button" aria-label={t('remove', { locality: a.locality })} onClick={() => ask(t('remove2', { locality: a.locality, pincode: a.pincode }), () => remove(a))} className="inline-flex size-9 items-center justify-center rounded-full text-ink-soft hover:bg-cream hover:text-danger">
            <Trash2 className="size-4" />
          </button>
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t('delivery')}
        accent="areas"
        description={t('customersCanOnlyCheckOut')}
        actions={
          <Button pill icon={<Plus className="size-4" />} onClick={() => open('new')}>
            {t('addArea')}</Button>
        }
      />
      <div className="flex flex-col gap-6">
        <DeliverySettings />
        <ErrorNote message={error} />
        <Panel title={t('serviceAreas')} flush>
          <DataTable columns={columns} rows={data?.items} rowKey={(a) => a.id} loading={loading} />
        </Panel>
      </div>

      {dialog}
      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? t('addDeliveryArea') : t('editDeliveryArea')} size="sm">
        <div className="flex flex-col gap-4">
          <Input label={t('pinCode')} inputMode="numeric" maxLength={6} value={pincode} onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))} />
          <Input label={t('locality')} value={locality} onChange={(e) => setLocality(e.target.value)} maxLength={80} />
          <Input label={t('city')} value={city} onChange={(e) => setCity(e.target.value)} maxLength={60} />
          <Input label={t('chargeOverride')} optional inputMode="decimal" hint={t('blankUsesTheDefaultDelivery')} value={override} onChange={(e) => setOverride(e.target.value)} />
          <Input label={t('notes')} optional value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} />
          <Switch label={t('deliveringHere')} checked={isActive} onChange={setActive} />
          <ErrorNote message={formError} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" pill onClick={() => setEditing(null)}>
              {t('cancel')}</Button>
            <Button pill loading={busy} onClick={() => void save()}>
              {t('saveArea')}</Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
