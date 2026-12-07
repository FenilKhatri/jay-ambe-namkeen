import { getTranslations } from 'next-intl/server';
import { useTranslations } from 'next-intl';
import type { Metadata } from 'next';
import Image from 'next/image';
import { Suspense } from 'react';
import { LoginForm } from '@/components/account/login-form';
import { Logo } from '@/components/layout/logo';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('adminSignIn'), robots: { index: false, follow: false } };
}

export default function AdminLoginPage() {
  const t = useTranslations('app.admin.login.page');
  return (
    <div className="theme-store grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <aside className="relative hidden overflow-hidden bg-herb-deep lg:block">
        <Image src="/images/hero/hero-3.jpg" alt="" fill priority sizes="50vw" className="object-cover object-[70%_center]" />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgb(20_24_10/0.9)_0%,rgb(20_24_10/0.35)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-paper">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-gold">{t('staffPortal')}</p>
          <p className="max-w-md font-serif text-4xl leading-[1.1]">
            {t.rich('runTheKitchenTheOrders', { em0: (c) => <em className="text-gold">{c}</em> })}</p>
        </div>
      </aside>
      <main id="main" className="flex flex-col bg-ivory px-5 py-8 sm:px-10 lg:px-16">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[440px] rounded-3xl border border-line bg-paper p-6 shadow-[0_40px_80px_-56px_rgb(60_40_10/0.55)] sm:p-9">
            <p className="eyebrow mb-3">{t('admin')}</p>
            <h1 className="text-4xl leading-tight">
              {t.rich('signInToTheDashboard', { em0: (c) => <em className="text-gold-deep">{c}</em> })}</h1>
            <p className="mb-8 mt-3 text-[15px] text-muted">{t('twoStepVerificationIsRequired')}</p>
            <Suspense>
              <LoginForm audience="admin" />
            </Suspense>
          </div>
        </div>
      </main>
    </div>
  );
}
