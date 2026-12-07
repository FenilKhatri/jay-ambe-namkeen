import { getLabel } from '@/i18n/labels-server';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { RETURN_REASON_LABELS, RETURN_REASONS } from '@jan/shared';
import { LegalPage } from '@/components/layout/legal-page';
import { Skeleton } from '@/components/ui/spinner';
import { getSettings } from '@/lib/api/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('returnsReplacements'), alternates: { canonical: '/return-policy' } };
}

async function PolicyBody() {
  const L = await getLabel();
  const t = await getTranslations('app.store.returnPolicy.page');
  const { policy, store } = await getSettings();
  return (
    <>
      <section>
        <p>{policy.policyNote}</p>
      </section>
      <section>
        <h2>{t('whenYouCanAsk')}</h2>
        <ul>
          <li>{t('requestsMustBeRaisedWithin', { returnWindowHours: policy.returnWindowHours })}</li>
          <li>{policy.allowReplacements ? t('replacementsAreAvailable') : t('replacementsAreCurrentlyNotOffered')}.</li>
          <li>{policy.allowReturns ? t('returnsAreAvailable') : t('returnsAreCurrentlyNotOffered')}.</li>
          {policy.requireImagesForDamage && <li>{t('forDamagedItemsPleaseAttach')}</li>}
        </ul>
      </section>
      <section>
        <h2>{t('eligibleReasons')}</h2>
        <ul>
          {RETURN_REASONS.filter((r) => r !== 'other').map((r) => (
            <li key={r}>{L(RETURN_REASON_LABELS[r])}</li>
          ))}
        </ul>
        <p className="mt-3">{t('asFoodProductsOpenedPacks')}</p>
      </section>
      <section>
        <h2>{t('howItWorks')}</h2>
        <p>
          {t.rich('openTheOrderInYour', { link0: (c) => <Link href="/account/orders" className="underline">{c}</Link>, storeName: store.storeName })}</p>
      </section>
    </>
  );
}

export default function ReturnPolicyPage() {
  const t = useTranslations('app.store.returnPolicy.page');
  return (
    <LegalPage eyebrow={t('policies')} title={t('returns')} accent="replacements">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <PolicyBody />
      </Suspense>
    </LegalPage>
  );
}
