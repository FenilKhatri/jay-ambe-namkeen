import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { ReactNode } from 'react';

/** Turmeric signboard shared by the live shop and its loading state. */
export function ShopMasthead({ children }: { children: ReactNode }) {
  const t = useTranslations('components.shop.shopMasthead');
  return (
    <header className="bg-gold text-herb-deep">
      <div className="container-page pt-4 pb-5 md:pt-5 md:pb-8">
        <nav aria-label={t('breadcrumb')}>
          <ol className="flex items-center gap-2 text-[13px]">
            <li>
              <Link href="/" className="focus-visible:outline-herb underline-offset-4 hover:underline focus-visible:outline-2">
                {t('home')}</Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="font-semibold">
              {t('shop')}</li>
          </ol>
        </nav>

        <div className="mt-3 mb-4 grid gap-2.5 md:mb-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:items-end lg:gap-12">
          <h1 className="text-[2.3rem] leading-[0.98] tracking-[-0.03em] sm:text-[3rem] md:text-[4rem] xl:text-[4.6rem]">
            {t('theFarsanCounter')}</h1>
          <p className="text-ink max-w-[34rem] text-[14px] leading-relaxed md:text-[15px] lg:pb-1">
            {t('wafersSlicedThinBhakharwadiRolled')}</p>
        </div>

        {children}
      </div>
    </header>
  );
}
