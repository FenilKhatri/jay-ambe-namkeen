import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { preload } from 'react-dom';
import { Logo } from '@/components/layout/logo';
import { Ornament } from '@/components/layout/decor';

export default function AuthLayout({ children }: LayoutProps<'/'>) {
  const t = useTranslations('app.auth.layout');
  preload('/fonts/anek-latin.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  return (
    <div className="theme-store grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <aside className="relative hidden overflow-hidden bg-herb-deep lg:block">
        <Image src="/images/hero/hero-2.jpg" alt={t('brassBowlsOfFreshlyMade')} fill priority sizes="50vw" className="object-cover object-[72%_center]" />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgb(18_53_36/0.92)_0%,rgb(18_53_36/0.3)_60%,rgb(18_53_36/0.05)_100%)]" />
        <Ornament name="paisley" className="absolute right-6 top-6 w-[120px] opacity-70" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-paper">
          <p className="mb-3 text-[15px] font-medium text-gold">{t('sinceTheFirstBatch')}</p>
          <p className="max-w-md text-[2.6rem] leading-[1] font-semibold tracking-[-0.02em] [font-stretch:82%]">
            {t.rich('everyPackIsFriedFresh', { em0: (c) => <>{c}</> })}</p>
        </div>
      </aside>
      <main id="main" className="flex flex-col bg-paper px-5 py-8 sm:px-10 lg:px-16">
        <Logo tone="brand" />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[440px] rounded-[24px] border border-line bg-paper p-6 sm:p-9">{children}</div>
        </div>
      </main>
    </div>
  );
}
