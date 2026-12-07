import { getTranslations } from 'next-intl/server';
import { useTranslations } from 'next-intl';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { VerifyEmail } from '@/components/account/password-forms';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('verifyEmail'), robots: { index: false } };
}

export default function Page() {
  const t = useTranslations('app.auth.verifyEmail.page');
  return (
    <>
      <h1 className="text-4xl leading-tight md:text-5xl">
        {t.rich('confirmingYourEmail', { em0: (c) => <em className="text-gold-deep">{c}</em> })}</h1>
      <p className="mb-8 mt-3 text-[15px] text-muted">{t('oneMomentWhileWeConfirm')}</p>
      <Suspense>
        <VerifyEmail />
      </Suspense>
    </>
  );
}
