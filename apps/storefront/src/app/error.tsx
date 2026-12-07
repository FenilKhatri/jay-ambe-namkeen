'use client';

import { useTranslations } from 'next-intl';
import { Button, ButtonLink } from '@/components/ui/button';

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('app.error');
  return (
    <div
      role="alert"
      className="theme-store flex min-h-dvh flex-col items-center justify-center px-6 py-24 text-center"
    >
      <p className="eyebrow mb-4">{t('somethingWentWrong')}</p>
      <h1 className="text-4xl md:text-6xl">
        {t.rich('aLittleHiccup', { em0: (c) => <em className="text-herb">{c}</em> })}</h1>
      <p className="text-muted mt-4 max-w-md text-[15px]">
        {t('weCouldnTLoadThis')}</p>
      <div className="mt-8 flex gap-3">
        <Button onClick={reset}>{t('tryAgain')}</Button>
        <ButtonLink href="/" variant="outline">
          {t('goHome')}</ButtonLink>
      </div>
    </div>
  );
}
