'use client';

import { useTranslations } from 'next-intl';
import { ImagePlus, X } from 'lucide-react';
import Image from 'next/image';
import { useRef, useState } from 'react';
import type { ImageDTO } from '@jan/shared';
import { Spinner } from '@/components/ui/spinner';
import { errorMessage } from '@/lib/api/client';
import { uploadImages, type UploadScope } from '@/lib/upload';

/** Upload + reorder-free gallery editor used by products, categories and banners. */
export function ImageField({ label, value, onChange, scope = 'catalog', max = 1 }: { label: string; value: ImageDTO[]; onChange: (next: ImageDTO[]) => void; scope?: UploadScope; max?: number }) {
  const t = useTranslations('components.admin.imageField');
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadImages(Array.from(files).slice(0, max - value.length), scope);
      onChange([...value, ...uploaded].slice(0, max));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div>
      <p className="mb-2 text-[13px] font-medium text-ink-soft">{label}</p>
      <div className="flex flex-wrap gap-3">
        {value.map((img, i) => (
          <div key={img.url} className="group relative size-24 overflow-hidden rounded-xl border border-line bg-cream">
            <Image src={img.url} alt={img.alt || ''} fill sizes="96px" className="object-cover" />
            <button type="button" aria-label={t('removeImage')} onClick={() => onChange(value.filter((_, j) => j !== i))} className="absolute right-1 top-1 inline-flex size-6 items-center justify-center rounded-full bg-ink/70 text-paper opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100">
              <X className="size-3.5" />
            </button>
            {i === 0 && max > 1 && <span className="absolute bottom-1 left-1 rounded-full bg-gold px-2 py-0.5 text-[10px] font-semibold text-herb-deep">{t('cover')}</span>}
          </div>
        ))}
        {value.length < max && (
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="flex size-24 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line-strong text-[12px] text-muted transition-colors hover:border-herb hover:text-herb">
            {busy ? <Spinner className="size-5" /> : <ImagePlus className="size-5" strokeWidth={1.5} />}
            {busy ? t('uploading') : t('addImage')}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple={max > 1} hidden onChange={(e) => void pick(e.target.files)} />
      {error && (
        <p role="alert" className="mt-2 text-[13px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
