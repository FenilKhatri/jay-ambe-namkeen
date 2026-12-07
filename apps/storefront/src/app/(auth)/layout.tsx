import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { Logo } from '@/components/layout/logo';
import { Ornament } from '@/components/layout/decor';

export default function AuthLayout({ children }: LayoutProps<'/'>) {
  const t = useTranslations('app.auth.layout');
  return (
    <div className="theme-store grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <aside className="relative hidden overflow-hidden bg-herb-deep lg:block">
        <Image src="/images/hero/hero-2.jpg" alt={t('brassBowlsOfFreshlyMade')} fill priority sizes="50vw" className="object-cover object-[72%_center]" />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgb(46_6_14/0.88)_0%,rgb(46_6_14/0.25)_65%,rgb(46_6_14/0.1)_100%)]" />
        <Ornament name="paisley" className="absolute right-6 top-6 w-[120px] opacity-70" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-paper">
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.28em] text-gold">{t('sinceTheFirstBatch')}</p>
          <p className="max-w-md font-serif text-4xl leading-[1.1]">
            {t.rich('everyPackIsFriedFresh', { em0: (c) => <em className="text-gold">{c}</em> })}</p>
        </div>
      </aside>
      <main id="main" className="flex flex-col bg-ivory px-5 py-8 sm:px-10 lg:px-16">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[440px] rounded-3xl border border-line bg-paper p-6 shadow-[0_40px_80px_-56px_rgb(60_40_10/0.55)] sm:p-9">{children}</div>
        </div>
      </main>
    </div>
  );
}
