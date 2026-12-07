'use client';

import { useTranslations } from 'next-intl';
import { MapPin, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AddressDTO, PublicSettingsDTO } from '@jan/shared';
import { AddressForm } from '@/components/checkout/address-form';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/misc';
import { Skeleton } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { AddressCard } from './_components/address-card';

export default function AddressesPage() {
  const t = useTranslations('app.store.account.addresses.page');
  const { toast } = useToast();
  const [items, setItems] = useState<AddressDTO[] | null>(null);
  const [maps, setMaps] = useState<PublicSettingsDTO['maps'] | null>(null);
  const [editing, setEditing] = useState<AddressDTO | 'new' | null>(null);
  const [deleting, setDeleting] = useState<AddressDTO | null>(null);

  const load = async () => setItems((await api<{ items: AddressDTO[] }>('/account/addresses')).items);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch on mount; state is set after the await, not synchronously
    void load();
    void api<PublicSettingsDTO>('/storefront/settings').then((s) => setMaps(s.maps));
  }, []);

  const remove = async (a: AddressDTO) => {
    try {
      await api(`/account/addresses/${a.id}`, { method: 'DELETE' });
      toast({ tone: 'success', title: t('addressRemoved') });
      setDeleting(null);
      await load();
    } catch (err) {
      toast({ tone: 'error', title: t('couldNotRemove'), description: errorMessage(err) });
    }
  };

  return (
    <div>
      <title>{t('addressesJayAmbeNamkeen')}</title>
      <div className="mb-8 flex items-end justify-between gap-4">
        <h1 className="text-4xl md:text-5xl">
          {t.rich('savedAddresses', { em0: (c) => <em className="text-gold-deep">{c}</em> })}</h1>
        {items && items.length > 0 && (
          <Button icon={<Plus className="size-4" />} onClick={() => setEditing('new')}>
            {t('addAddress')}</Button>
        )}
      </div>
      {!items ? (
        <Skeleton className="h-48 w-full" />
      ) : items.length === 0 ? (
        <EmptyState icon={<MapPin className="size-8" strokeWidth={1.3} />} title={t('noSavedAddresses')} description={t('saveYourHomeOrOffice')} action={<Button onClick={() => setEditing('new')}>{t('addAnAddress')}</Button>} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {items.map((a) => (
            <AddressCard key={a.id} address={a} onEdit={() => setEditing(a)} onDelete={() => setDeleting(a)} />
          ))}
        </ul>
      )}

      {editing && maps && (
        <Dialog open onClose={() => setEditing(null)} title={editing === 'new' ? t('addAnAddress') : t('editAddress')} size="lg">
          <AddressForm
            initial={editing === 'new' ? null : editing}
            maps={maps}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              toast({ tone: 'success', title: t('addressSaved') });
              void load();
            }}
          />
        </Dialog>
      )}
      {deleting && (
        <Dialog open onClose={() => setDeleting(null)} title={t('removeThisAddress')} size="sm">
          <p className="text-[14px] text-ink-soft">
            {deleting.line1}, {deleting.area} {deleting.pincode}
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              {t('keep')}</Button>
            <Button variant="danger" onClick={() => void remove(deleting)}>
              {t('remove')}</Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
