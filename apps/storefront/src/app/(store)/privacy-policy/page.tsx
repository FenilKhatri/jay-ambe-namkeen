import { getTranslations } from 'next-intl/server';
import { useTranslations } from 'next-intl';
import type { Metadata } from 'next';
import { LegalPage } from '@/components/layout/legal-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('privacyPolicy'), alternates: { canonical: '/privacy-policy' } };
}

/* Template text describing how this application actually handles data. Review with a legal advisor before launch. */
export default function PrivacyPage() {
  const t = useTranslations('app.store.privacyPolicy.page');
  return (
    <LegalPage eyebrow={t('policies')} title={t('privacy')} accent="policy">
      <section>
        <h2>{t('whatWeCollect')}</h2>
        <ul>
          <li>{t('accountDetailsNameEmailMobile')}</li>
          <li>{t('deliveryDetailsSavedAddressesAnd')}</li>
          <li>{t('orderHistoryReviewsFeedbackAnd')}</li>
        </ul>
      </section>
      <section>
        <h2>{t('howWeUseIt')}</h2>
        <p>{t('toDeliverYourOrdersContact')}</p>
      </section>
      <section>
        <h2>{t('location')}</h2>
        <p>{t('weNeverTrackYourLocation')}</p>
      </section>
      <section>
        <h2>{t('security')}</h2>
        <p>{t('passwordsAreStoredAsStrong')}</p>
      </section>
      <section>
        <h2>{t('yourChoices')}</h2>
        <p>{t('youCanUpdateYourProfile')}</p>
      </section>
    </LegalPage>
  );
}
