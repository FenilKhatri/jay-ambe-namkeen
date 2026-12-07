'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { ImagePlus, X } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { RETURN_REASON_LABELS, RETURN_REASONS, type ImageDTO, type OrderDTO, type ReturnKind, type ReturnReason } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Checkbox, QuantityStepper } from '@/components/ui/choice';
import { Dropdown } from '@/components/ui/dropdown';
import { Textarea } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { uploadImages } from '@/lib/upload';

export function ReturnDialog({ order, kind, onClose, onDone }: { order: OrderDTO; kind: ReturnKind | null; onClose: () => void; onDone: (order: OrderDTO) => void }) {
  const L = useLabel();
  const t = useTranslations('components.account.returnDialog');
  const { toast } = useToast();
  const [reason, setReason] = useState<ReturnReason>('damaged');
  const [details, setDetails] = useState('');
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [images, setImages] = useState<ImageDTO[]>([]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!kind) return null;

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const uploaded = await uploadImages([...files].slice(0, 4 - images.length), 'return');
      setImages((prev) => [...prev, ...uploaded].slice(0, 4));
    } catch (err) {
      toast({ tone: 'error', title: t('uploadFailed'), description: errorMessage(err) });
    } finally {
      setUploading(false);
    }
  };

  const items = Object.entries(selected).filter(([, q]) => q > 0).map(([itemId, quantity]) => ({ itemId, quantity }));
  const submit = async () => {
    setBusy(true);
    try {
      const res = await api<{ order: OrderDTO }>(`/account/orders/${order.id}/returns`, { method: 'POST', body: { kind, reason, details: details.trim(), items, images } });
      onDone(res.order);
      toast({ tone: 'success', title: t('requestSubmitted'), description: t('weLlReviewItAnd') });
      onClose();
    } catch (err) {
      toast({ tone: 'error', title: t('requestNotSubmitted'), description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={onClose} title={kind === 'return' ? t('requestAReturn') : t('requestAReplacement')} description={t('selectTheAffectedItemsAnd')} size="md">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[13px] font-medium text-ink-soft">{t('items')}</legend>
        {order.items.map((i) => (
          <div key={i.id} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5">
            <Checkbox
              label={
                <>
                  {i.name} <span className="text-muted">· {i.packLabel}</span>
                </>
              }
              checked={(selected[i.id] ?? 0) > 0}
              onChange={(e) => setSelected((prev) => ({ ...prev, [i.id]: e.target.checked ? i.quantity : 0 }))}
            />
            {(selected[i.id] ?? 0) > 0 && i.quantity > 1 && (
              <QuantityStepper size="sm" value={selected[i.id] ?? 1} min={1} max={i.quantity} label={t('quantityOf', { name: i.name })} onChange={(q) => setSelected((prev) => ({ ...prev, [i.id]: q }))} />
            )}
          </div>
        ))}
      </fieldset>
      <div className="mt-5 flex flex-col gap-5">
        <Dropdown<ReturnReason> label={t('reason')} value={reason} onChange={setReason} options={RETURN_REASONS.map((r) => ({ value: r, label: L(RETURN_REASON_LABELS[r]) }))} />
        <Textarea label={t('details')} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1500} placeholder={t('tellUsWhatHappenedAt')} />
        <div>
          <p className="mb-2 text-[13px] font-medium text-ink-soft">{t('photosUpTo4')}</p>
          <div className="flex flex-wrap gap-2">
            {images.map((img) => (
              <div key={img.url} className="relative size-20 overflow-hidden rounded-lg bg-cream">
                <Image src={img.url} alt={t('attachedPhoto')} fill sizes="80px" className="object-cover" />
                <button type="button" aria-label={t('removePhoto')} onClick={() => setImages((p) => p.filter((x) => x.url !== img.url))} className="absolute right-1 top-1 rounded-full bg-paper/90 p-0.5">
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
            {images.length < 4 && (
              <label className="flex size-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line-strong text-[11px] text-muted hover:border-ink">
                <ImagePlus className="size-5" />
                {uploading ? t('uploading') : t('add')}
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="sr-only" onChange={(e) => void onFiles(e.target.files)} disabled={uploading} />
              </label>
            )}
          </div>
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose}>
          {t('cancel')}</Button>
        <Button loading={busy} disabled={items.length === 0 || details.trim().length < 10 || uploading} onClick={() => void submit()}>
          {t('submitRequest')}</Button>
      </div>
    </Dialog>
  );
}
