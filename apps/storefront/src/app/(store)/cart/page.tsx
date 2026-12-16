import { getTranslations } from 'next-intl/server';
import { useTranslations } from 'next-intl';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CartView } from '@/components/checkout/cart-view';
import { CustomerOnly } from '@/components/checkout/sign-in-prompt';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('yourCart'), robots: { index: false } };
}

export default function CartPage() {
  const t = useTranslations('app.store.cart.page');
  return (
    <div className="container-page pb-24 pt-8 md:pt-12">
      <nav aria-label={t('breadcrumb')} className="mb-4 text-[14px] text-muted">
        <Link href="/" className="transition-colors hover:text-herb">
          {t('home')}</Link>{' '}
        / <span className="text-ink">{t('cart')}</span>
      </nav>
      <h1 className="mb-8 text-[2.6rem] leading-none md:mb-10 md:text-[3.6rem]">{t.rich('yourCart', { em0: (c) => <>{c}</> })}</h1>
      <CustomerOnly returnTo="/cart" allowGuests>
        <CartView />
      </CustomerOnly>
    </div>
  );
}
