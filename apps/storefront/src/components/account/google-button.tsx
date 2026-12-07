'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api/client';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.27c0-.82-.07-1.6-.2-2.36H12v4.47h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.55-5.17 3.55-8.74Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.88-3A7.2 7.2 0 0 1 12 19.3a7.16 7.16 0 0 1-6.73-4.96H1.26v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.27 14.34a7.2 7.2 0 0 1 0-4.68v-3.1H1.26a12 12 0 0 0 0 10.88l4.01-3.1Z" />
      <path fill="#EA4335" d="M12 4.75c1.76 0 3.35.6 4.6 1.8l3.44-3.44A11.97 11.97 0 0 0 1.26 6.56l4.01 3.1A7.16 7.16 0 0 1 12 4.75Z" />
    </svg>
  );
}

export function GoogleButton({ returnTo }: { returnTo: string }) {
  const t = useTranslations('components.account.googleButton');
  const [enabled, setEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    api<{ google: boolean }>('/auth/providers').then((p) => setEnabled(p.google)).catch(() => setEnabled(false));
  }, []);
  if (!enabled) return null;
  return (
    <>
      <a href={`/api/auth/google?returnTo=${encodeURIComponent(returnTo)}`} className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-full border border-line-strong bg-paper text-sm font-medium text-ink transition-colors hover:border-ink">
        <GoogleIcon />  {t('continueWithGoogle')}</a>
      <div className="my-6 flex items-center gap-4 text-[12px] uppercase tracking-[0.16em] text-faint">
        <span className="h-px flex-1 bg-line" />  {t('or')} <span className="h-px flex-1 bg-line" />
      </div>
    </>
  );
}
