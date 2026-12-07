import { getTranslations } from 'next-intl/server';
import { useTranslations } from 'next-intl';
import type { Metadata } from 'next';
import { LegalPage } from '@/components/layout/legal-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('termsOfService'), alternates: { canonical: '/terms' } };
}

/* Template terms reflecting how the store operates. Review with a legal advisor before launch. */
export default function TermsPage() {
  const t = useTranslations('app.store.terms.page');
  return (
    <LegalPage eyebrow={t('policies')} title={t('termsOf')} accent="service">
      <section>
        <h2>{t('orders')}</h2>
        <p>{t('placingAnOrderIsAn')}</p>
      </section>
      <section>
        <h2>{t('deliveryArea')}</h2>
        <p>{t('weDeliverOnlyToPin')}</p>
      </section>
      <section>
        <h2>{t('payment')}</h2>
        <p>{t('paymentIsCollectedOnDelivery')}</p>
      </section>
      <section>
        <h2>{t('cancellations')}</h2>
        <p>{t('youCanCancelOnlineUntil')}</p>
      </section>
      <section>
        <h2>{t('reviews')}</h2>
        <p>{t('productReviewsAreLimitedTo')}</p>
      </section>
    </LegalPage>
  );
}
