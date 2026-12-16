import { getTranslations } from 'next-intl/server';
import { useTranslations } from 'next-intl';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from '@/components/account/login-form';
import { AuthSwitchLink } from '@/components/account/auth-switch-link';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('signIn'), robots: { index: false } };
}

export default function LoginPage() {
  const t = useTranslations('app.auth.login.page');
  return (
    <>
      <p className="eyebrow mb-3">{t('welcomeBack')}</p>
      <h1 className="text-4xl leading-tight md:text-5xl">
        {t.rich('signInToYourPantry', { em0: (c) => <>{c}</> })}</h1>
      <p className="mb-8 mt-3 text-[15px] text-muted">{t('trackOrdersSaveFavouritesAnd')}</p>
      <Suspense>
        <LoginForm />
      </Suspense>
      <Suspense>
        <p className="mt-8 text-[14px] text-muted">
          {t.rich('newHereCreateAnAccount', { link0: (c) => <AuthSwitchLink to="/register" className="font-medium text-ink underline underline-offset-4">{c}</AuthSwitchLink> })}
        </p>
      </Suspense>
    </>
  );
}
