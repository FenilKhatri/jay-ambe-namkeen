import { getTranslations } from 'next-intl/server';
import { useTranslations } from 'next-intl';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ResetPasswordForm } from '@/components/account/password-forms';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('resetPassword'), robots: { index: false } };
}

export default function Page() {
  const t = useTranslations('app.auth.resetPassword.page');
  return (
    <>
      <h1 className="text-4xl leading-tight md:text-5xl">
        {t.rich('chooseANewPassword', { em0: (c) => <em className="text-gold-deep">{c}</em> })}</h1>
      <p className="mb-8 mt-3 text-[15px] text-muted">{t('pickSomethingYouHavenT')}</p>
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </>
  );
}
