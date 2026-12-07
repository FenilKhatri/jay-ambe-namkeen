import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button';

export default function NotFound() {
  const t = useTranslations('app.notFound');
  return (
    <main
      id="main"
      className="theme-store flex min-h-dvh flex-col items-center justify-center px-6 text-center"
    >
      <p className="eyebrow mb-4">404</p>
      <h1 className="text-5xl leading-[1.02] md:text-7xl">
        {t.rich('thisPageHasBeenSnacked', { em0: (c) => <em className="text-herb">{c}</em> })}</h1>
      <p className="text-muted mt-5 max-w-md text-[15px]">
        {t('thePageYouReLooking')}</p>
      <div className="mt-10 flex gap-3">
        <ButtonLink href="/products">{t('shopTheCollection')}</ButtonLink>
        <ButtonLink href="/" variant="outline">
          {t('home')}</ButtonLink>
      </div>
      <Link href="/contact" className="text-muted mt-6 text-[13px] underline underline-offset-4">
        {t('needHelpContactUs')}</Link>
    </main>
  );
}
