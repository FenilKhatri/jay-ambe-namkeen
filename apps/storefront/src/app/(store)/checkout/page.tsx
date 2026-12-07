import { getTranslations } from 'next-intl/server';
import { useTranslations } from 'next-intl';
import type { Metadata } from 'next';
import { CheckoutView } from '@/components/checkout/checkout-view';
import { CustomerOnly } from '@/components/checkout/sign-in-prompt';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('checkout'), robots: { index: false } };
}

export default function CheckoutPage() {
  const t = useTranslations('app.store.checkout.page');
  return (
    <div className="container-page pb-24 pt-8 md:pt-12">
      <p className="eyebrow mb-3">{t('secureCheckout')}</p>
      <h1 className="mb-10 text-[2.8rem] leading-none md:text-[3.8rem]">
        {t.rich('almostThere', { em0: (c) => <em className="text-gold-deep">{c}</em> })}</h1>
      <CustomerOnly returnTo="/checkout" title={t('signInToCheckOut')}>
        <CheckoutView />
      </CustomerOnly>
    </div>
  );
}
