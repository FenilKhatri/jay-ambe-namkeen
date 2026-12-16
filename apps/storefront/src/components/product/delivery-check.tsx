'use client';

import { useTranslations } from 'next-intl';
import { CheckCircle2, MapPin, XCircle } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '@/lib/api/client';
import { cn } from '@/lib/cn';

const STORAGE_KEY = 'jay-ambe:pincode';

type Result = { pincode: string; serviceable: boolean; localities: string[] } | null;

function remembered(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

/**
 * "Do you deliver to me?" answered before checkout, from the service areas set in admin.
 * The last pincode checked is remembered on this device so the answer is there next time.
 */
export function DeliveryCheck({
  tone = 'light',
  className,
}: {
  tone?: 'light' | 'dark';
  className?: string;
}) {
  const t = useTranslations('components.product.deliveryCheck');
  const [pincode, setPincode] = useState('');
  const [result, setResult] = useState<Result>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dark = tone === 'dark';

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable after hydration
    setPincode((current) => current || remembered());
  }, []);

  const check = async (e: FormEvent) => {
    e.preventDefault();
    const pin = pincode.trim();
    if (!/^[1-9]\d{5}$/.test(pin)) {
      setError(t('enterSixDigits'));
      setResult(null);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ serviceable: boolean; localities: string[] }>(
        `/storefront/service-areas/check?pincode=${pin}`,
      );
      setResult({ pincode: pin, ...res });
      try {
        window.localStorage.setItem(STORAGE_KEY, pin);
      } catch {}
    } catch {
      setError(t('couldNotCheck'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={className}>
      <form
        onSubmit={(e) => void check(e)}
        noValidate
        className={cn(
          'flex h-12 items-center gap-2 rounded-[12px] border pr-1.5 pl-3.5',
          dark
            ? 'border-paper/25 bg-paper/10 focus-within:border-gold'
            : 'border-line-strong bg-paper focus-within:border-herb',
        )}
      >
        <MapPin
          className={cn('size-[18px] shrink-0', dark ? 'text-gold' : 'text-herb')}
          aria-hidden
        />
        <label className="sr-only" htmlFor="delivery-pincode">
          {t('pincode')}
        </label>
        <input
          id="delivery-pincode"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          value={pincode}
          onChange={(e) => {
            setPincode(e.target.value.replace(/\D/g, ''));
            setResult(null);
            setError(null);
          }}
          placeholder={t('enterPincode')}
          className={cn(
            'h-full min-w-0 flex-1 bg-transparent text-[16px] tabular-nums outline-none',
            dark ? 'placeholder:text-paper/55' : 'placeholder:text-faint',
          )}
        />
        <button
          type="submit"
          disabled={busy}
          className={cn(
            'h-9 shrink-0 rounded-[9px] px-4 text-[14.5px] font-semibold transition-colors disabled:opacity-60',
            dark ? 'bg-gold text-ink hover:brightness-95' : 'bg-herb text-paper hover:bg-herb-deep',
          )}
        >
          {t('check')}
        </button>
      </form>
      <div aria-live="polite" className="min-h-6">
        {error && (
          <p className={cn('mt-2 text-[14px]', dark ? 'text-gold-soft' : 'text-danger')}>{error}</p>
        )}
        {result && (
          <p
            className={cn(
              'mt-2 flex items-start gap-2 text-[14.5px] leading-snug',
              dark ? 'text-paper/90' : result.serviceable ? 'text-success' : 'text-ink-soft',
            )}
          >
            {result.serviceable ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
            ) : (
              <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            )}
            {result.serviceable
              ? t('weDeliverTo', { place: result.localities.join(', ') || result.pincode })
              : t('notYet', { pincode: result.pincode })}
          </p>
        )}
      </div>
    </div>
  );
}
