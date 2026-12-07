'use client';

import { useTranslations } from 'next-intl';
import { CheckCircle2, MapPin, Plus } from 'lucide-react';
import type { AddressDTO } from '@jan/shared';
import { cn } from '@/lib/cn';

export function SavedAddresses({
  addresses,
  addressId,
  onSelect,
  onAdd,
}: {
  addresses: AddressDTO[];
  addressId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
}) {
  const t = useTranslations('components.checkout.savedAddresses');
  return (
    <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t('savedAddresses')}>
      {addresses.map((a) => (
        <label key={a.id} className={cn('relative flex cursor-pointer flex-col gap-1 rounded-xl border p-4 text-[14px] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-herb/40', a.id === addressId ? 'border-herb bg-herb-soft/40 ring-1 ring-herb' : 'border-line-strong/60 hover:border-herb/60', !a.serviceable && 'cursor-not-allowed opacity-60')}>
          <input type="radio" name="address" value={a.id} checked={a.id === addressId} disabled={!a.serviceable} onChange={() => onSelect(a.id)} className="sr-only" />
          <span className="flex items-center justify-between">
            <span className="eyebrow">{a.label}</span>
            {a.id === addressId && <CheckCircle2 className="size-4 text-herb" />}
          </span>
          <span className="font-medium text-ink">{a.fullName}</span>
          <span className="text-ink-soft">
            {a.line1}
            {a.line2 ? `, ${a.line2}` : ''}, {a.area}, {a.city} {a.pincode}
          </span>
          <span className="text-muted">+91 {a.phone}</span>
          {a.location && (
            <span className="flex items-center gap-1 text-[12px] text-success">
              <MapPin className="size-3.5" />  {t('mapPinSaved')}</span>
          )}
          {!a.serviceable && <span className="text-[12px] font-medium text-danger">{t('outsideOurDeliveryArea')}</span>}
        </label>
      ))}
      <button type="button" onClick={onAdd} className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong text-[14px] text-ink-soft hover:border-ink hover:text-ink">
        <Plus className="size-5" />  {t('addANewAddress')}</button>
    </div>
  );
}
