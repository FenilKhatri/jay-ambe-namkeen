'use client';

import { useTranslations } from 'next-intl';
import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Slide-in panel from the side instead of a centred modal. */
  side?: 'left' | 'right';
}

/**
 * Accessible modal built on the native dialog element: focus containment, Escape to
 * close and an inert background come from the platform.
 */
export function Dialog({ open, onClose, title, description, children, size = 'md', side }: DialogProps) {
  const t = useTranslations('components.ui.dialog');
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  const width = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' }[size];
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-label={title}
      className={cn(
        'bg-paper p-0 text-ink shadow-pop backdrop:bg-ink/40 open:animate-fade-in',
        side
          ? cn('fixed inset-y-0 m-0 h-dvh max-h-dvh w-[88vw] max-w-sm', side === 'left' ? 'left-0 right-auto open:animate-slide-in' : 'right-0 left-auto')
          : cn('m-auto w-[calc(100vw-2rem)] rounded-md', width),
      )}
    >
      <div className={cn('flex flex-col', side && 'h-full')}>
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-xl leading-tight">{title}</h2>
            {description && <div className="mt-1 text-sm text-muted">{description}</div>}
          </div>
          <button type="button" onClick={onClose} aria-label={t('close')} className="-mr-1 rounded-full p-2 text-muted hover:bg-cream hover:text-ink">
            <X className="size-5" />
          </button>
        </header>
        <div className={cn('px-5 py-5', side && 'flex-1 overflow-y-auto')}>{children}</div>
      </div>
    </dialog>
  );
}
