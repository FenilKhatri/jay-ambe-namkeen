import { getTranslations } from 'next-intl/server';
import { useTranslations } from 'next-intl';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthSwitchLink } from '@/components/account/auth-switch-link';
import { RegisterForm } from '@/components/account/register-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('createAnAccount'), robots: { index: false } };
}

export default function RegisterPage() {
  const t = useTranslations('app.auth.register.page');
  return (
    <>
      <p className="eyebrow mb-3">{t('joinUs')}</p>
      <h1 className="text-4xl leading-tight md:text-5xl">
        {t.rich('createYourAccount', { em0: (c) => <em className="text-gold-deep">{c}</em> })}</h1>
      <p className="mb-8 mt-3 text-[15px] text-muted">{t('saveAddressesReorderFavouritesAnd')}</p>
      <Suspense>
        <RegisterForm />
      </Suspense>
      <Suspense>
        <p className="mt-8 text-[14px] text-muted">
          {t.rich('alreadyHaveAnAccountSign', { link0: (c) => <AuthSwitchLink to="/login" className="font-medium text-ink underline underline-offset-4">{c}</AuthSwitchLink> })}
        </p>
      </Suspense>
    </>
  );
}
