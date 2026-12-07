import { useTranslations } from 'next-intl';
import { MapPin, Pencil, Trash2 } from 'lucide-react';
import type { AddressDTO } from '@jan/shared';
import { Badge } from '@/components/ui/misc';

export function AddressCard({ address: a, onEdit, onDelete }: { address: AddressDTO; onEdit: () => void; onDelete: () => void }) {
  const t = useTranslations('app.store.account.addresses.components.addressCard');
  return (
    <li className="flex flex-col rounded-2xl border border-line bg-paper p-5 text-[14px]">
      <div className="flex items-center gap-2">
        <span className="eyebrow">{a.label}</span>
        {a.isDefault && <Badge tone="herb">{t('default')}</Badge>}
        {!a.serviceable && <Badge tone="danger">{t('outsideDeliveryArea')}</Badge>}
      </div>
      <p className="mt-3 font-medium">{a.fullName}</p>
      <p className="text-ink-soft">
        {a.line1}
        {a.line2 && `, ${a.line2}`}, {a.area}, {a.city}, {a.state} {a.pincode}
      </p>
      {a.landmark && <p className="text-muted">{t('near', { landmark: a.landmark })}</p>}
      <p className="mt-1 text-muted">+91 {a.phone}</p>
      {a.location && <p className="mt-1 flex items-center gap-1 text-[12px] text-success"><MapPin className="size-3.5" />  {t('mapPinSaved')}</p>}
      <div className="mt-auto flex gap-4 pt-4 text-[13px]">
        <button type="button" onClick={onEdit} className="inline-flex items-center gap-1.5 hover:text-herb">
          <Pencil className="size-3.5" />  {t('edit')}</button>
        <button type="button" onClick={onDelete} className="inline-flex items-center gap-1.5 text-muted hover:text-danger">
          <Trash2 className="size-3.5" />  {t('remove')}</button>
      </div>
    </li>
  );
}
