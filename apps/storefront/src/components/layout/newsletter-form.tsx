'use client';

import { useTranslations } from 'next-intl';
import { Check } from 'lucide-react';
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
          dark ? 'text-gold' : line ? 'text-ink' : 'text-success',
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
            ? 'items-center gap-3 border-b border-ink/35 focus-within:border-herb'
            : 'rounded-full border',
          line
            ? ''
            : dark
              ? 'bg-paper focus-within:ring-gold border-transparent p-1 focus-within:ring-2'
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
                ? 'h-11 w-full px-4'
                : 'h-11 px-4',
          )}
        />
        <button
          type="submit"
          disabled={state === 'busy'}
          className={cn(
            'inline-flex shrink-0 items-center gap-2 font-semibold transition-colors disabled:opacity-60',
            line
              ? 'h-14 text-[11px] tracking-[0.22em] text-herb uppercase hover:text-ink'
              : dark
                ? 'bg-gold text-ink h-11 px-5 text-[15px] hover:brightness-95'
                : 'bg-herb text-paper hover:bg-herb-deep h-11 rounded-full px-5 text-[14px]',
            dark && 'rounded-full',
          )}
        >
          {t('subscribe')}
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
