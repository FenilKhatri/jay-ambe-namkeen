'use client';

import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { ImageDTO } from '@jan/shared';
import { cn } from '@/lib/cn';

export function ProductGallery({ images, name }: { images: ImageDTO[]; name: string }) {
  const t = useTranslations('components.product.gallery');
  const [index, setIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [origin, setOrigin] = useState('50% 50%');
  const dialog = useRef<HTMLDialogElement>(null);
  const count = images.length;
  const current = images[index];

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (zoomOpen && !el.open) el.showModal();
    if (!zoomOpen && el.open) el.close();
  }, [zoomOpen]);

  const go = (d: number) => setIndex((i) => (i + d + count) % count);

  if (!current) {
    return <div className="flex aspect-square items-center justify-center rounded-2xl bg-cream font-serif text-6xl text-faint">{name.charAt(0)}</div>;
  }

  return (
    <div className="flex flex-col-reverse gap-4 md:flex-row lg:sticky lg:top-24 lg:self-start">
      {count > 1 && (
        <div className="flex gap-3 overflow-x-auto no-scrollbar md:w-20 md:flex-col md:overflow-visible" role="tablist" aria-label={t('productImages')}>
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={t('showImage', { value: i + 1 })}
              onClick={() => setIndex(i)}
              className={cn('relative aspect-square w-16 shrink-0 overflow-hidden rounded-xl bg-cream ring-offset-2 ring-offset-ivory transition md:w-full', i === index ? 'ring-2 ring-herb' : 'opacity-70 hover:opacity-100')}
            >
              <Image src={img.url} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      <div
        className="group relative aspect-square min-w-0 flex-1 cursor-zoom-in overflow-hidden rounded-[28px] border border-line bg-cream shadow-[0_40px_70px_-50px_rgb(60_40_10/0.6)] md:max-h-[calc(100dvh-9.5rem)]"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
        }}
        onClick={() => setZoomOpen(true)}
      >
        <Image src={current.url} alt={current.alt} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover transition-transform duration-500 ease-out md:group-hover:scale-[1.6]" style={{ transformOrigin: origin }} />
        <button type="button" onClick={(e) => { e.stopPropagation(); setZoomOpen(true); }} aria-label={t('openFullScreenImage')} className="absolute bottom-4 right-4 inline-flex size-11 items-center justify-center rounded-full bg-paper/90 text-ink shadow-sm">
          <Expand className="size-4" />
        </button>
        {count > 1 && (
          <div className="absolute inset-x-4 top-1/2 flex -translate-y-1/2 justify-between md:hidden">
            <button type="button" onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label={t('previousImage')} className="inline-flex size-11 items-center justify-center rounded-full bg-paper/90">
              <ChevronLeft className="size-4" />
            </button>
            <button type="button" onClick={(e) => { e.stopPropagation(); go(1); }} aria-label={t('nextImage')} className="inline-flex size-11 items-center justify-center rounded-full bg-paper/90">
              <ChevronRight className="size-4" />
            </button>
          </div>
        )}
      </div>

      <dialog ref={dialog} onClose={() => setZoomOpen(false)} aria-label={t('images', { name })} className="m-0 h-dvh max-h-none w-screen max-w-none bg-ink/95 p-0 backdrop:bg-ink/80">
        <div className="relative flex h-full items-center justify-center p-4 md:p-12">
          <div className="relative h-full w-full">
            <Image src={current.url} alt={current.alt} fill sizes="100vw" className="object-contain" />
          </div>
          <button type="button" onClick={() => setZoomOpen(false)} aria-label={t('close')} className="absolute right-4 top-4 inline-flex size-11 items-center justify-center rounded-full bg-paper text-ink">
            <X className="size-5" />
          </button>
          {count > 1 && (
            <>
              <button type="button" onClick={() => go(-1)} aria-label={t('previousImage')} className="absolute left-4 inline-flex size-11 items-center justify-center rounded-full bg-paper/90 text-ink">
                <ChevronLeft className="size-5" />
              </button>
              <button type="button" onClick={() => go(1)} aria-label={t('nextImage')} className="absolute right-4 inline-flex size-11 items-center justify-center rounded-full bg-paper/90 text-ink">
                <ChevronRight className="size-5" />
              </button>
              <p className="absolute bottom-6 font-serif text-sm text-paper/80 tabular-nums">
                {index + 1} / {count}
              </p>
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
