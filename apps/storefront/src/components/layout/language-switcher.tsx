'use client';

import { Check, Languages } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { LOCALES, LOCALE_NAMES, type Locale } from '@/i18n/config';
import { cn } from '@/lib/cn';

const SHORT: Record<Locale, string> = { en: 'EN', gu: 'ગુ', hi: 'हि' };

/** Translate button: puts ?lang= on the current URL; the proxy stores it in a cookie for later pages. */
export function LanguageSwitcher({
  className,
  overlay = false,
}: {
  className?: string;
  overlay?: boolean;
}) {
  const t = useTranslations('common');
  const locale = useLocale() as Locale;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  function choose(next: Locale) {
    setOpen(false);
    if (next === locale) return;
    const url = new URL(window.location.href);
    url.searchParams.set('lang', next);
    // Full load so server-rendered pages, cached API data and client state all switch together.
    window.location.assign(url);
  }

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('language')}
        className={cn(
          'inline-flex h-10 items-center gap-1 rounded-full px-2.5 text-[13px] font-semibold',
          overlay ? 'hover:bg-paper/10' : 'hover:bg-cream',
        )}
      >
        <Languages className="size-[19px]" strokeWidth={1.7} />
        <span aria-hidden>{SHORT[locale]}</span>
      </button>
      {open && (
        <ul
          role="menu"
          className="border-line bg-paper text-ink shadow-pop absolute top-full right-0 z-50 mt-2 w-40 rounded-lg border p-1.5"
        >
          {LOCALES.map((l) => (
            <li key={l} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={l === locale}
                lang={l}
                onClick={() => choose(l)}
                className="text-ink-soft hover:bg-cream hover:text-ink flex w-full items-center justify-between rounded-md px-3 py-2 text-[14px]"
              >
                {LOCALE_NAMES[l]}
                {l === locale && <Check className="text-herb size-4" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
