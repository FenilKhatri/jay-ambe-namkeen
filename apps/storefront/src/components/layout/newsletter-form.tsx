'use client';

import { useTranslations } from 'next-intl';
import { ArrowRight, Check } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '@/lib/api/client';
import { cn } from '@/lib/cn';

export function NewsletterForm({ tone = 'light' }: { tone?: 'light' | 'dark' | 'line' }) {
  const t = useTranslations('components.layout.newsletterForm');
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);
  const dark = tone === 'dark';
  // `line`: editorial underline field with a text button, on the light newsletter band.
  const line = tone === 'line';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setState('busy');
    setError(null);
    try {
      await api('/newsletter', { method: 'POST', body: { email } });
      setState('done');
      setEmail('');
    } catch (err) {
      setError(errorMessage(err));
      setState('idle');
    }
  };

  if (state === 'done') {
    return (
      <p
        role="status"
        className={cn(
          'flex items-center gap-2 text-[15px]',
          dark ? 'text-gold' : line ? 'text-[#35291F]' : 'text-success',
        )}
      >
        <Check className="size-4" />  {t('youReSubscribedWatchYour')}</p>
    );
  }
  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-2">
      <div
        className={cn(
          'flex overflow-hidden transition-colors',
          line
            ? 'items-center gap-3 border-b border-[#35291F]/35 focus-within:border-[#650D1B]'
            : 'rounded-full border',
          line
            ? ''
            : dark
              ? 'bg-paper focus-within:ring-gold border-transparent shadow-[0_14px_30px_-18px_rgb(0_0_0/0.55)] focus-within:ring-2'
              : 'border-line-strong/70 bg-paper focus-within:border-gold p-1.5',
        )}
      >
        <label htmlFor="newsletter-email" className="sr-only">
          {t('emailAddress')}</label>
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t('enterYourEmailAddress')}
          autoComplete="email"
          className={cn(
            'text-ink placeholder:text-faint min-w-0 flex-1 bg-transparent text-[15px] outline-none',
            line
              ? 'h-14 px-0 text-[16px] placeholder:text-[#958573]'
              : dark
                ? 'h-[52px] w-full px-4 sm:h-[54px] sm:px-6'
                : 'h-11 px-4',
          )}
        />
        <button
          type="submit"
          disabled={state === 'busy'}
          className={cn(
            'inline-flex shrink-0 items-center gap-2 font-semibold transition-colors disabled:opacity-60',
            line
              ? 'h-14 text-[11px] tracking-[0.22em] text-[#650D1B] uppercase hover:text-[#35291F]'
              : dark
                ? 'bg-gold text-ink h-[52px] px-5 text-[14px] hover:bg-[#efb653] sm:h-[54px] sm:px-7 sm:text-[15px]'
                : 'bg-herb text-paper hover:bg-herb-deep h-11 rounded-full px-5 text-[14px]',
            dark && 'rounded-full',
          )}
        >
          {t('subscribe')} <ArrowRight className="size-4" />
        </button>
      </div>
      {error && (
        <p
          role="alert"
          className={cn('text-[13px]', line ? '' : 'px-4', dark ? 'text-gold-soft' : 'text-danger')}
        >
          {error}
        </p>
      )}
    </form>
  );
}
