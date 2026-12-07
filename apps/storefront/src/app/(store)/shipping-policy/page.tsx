import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { formatPaise } from '@jan/shared';
import { LegalPage } from '@/components/layout/legal-page';
import { Skeleton } from '@/components/ui/spinner';
import { getServiceAreas, getSettings } from '@/lib/api/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('shippingPolicy'), alternates: { canonical: '/shipping-policy' } };
}

/** Rendered from live delivery settings and service areas managed in the dashboard. */
async function ShippingBody() {
  const t = await getTranslations('app.store.shippingPolicy.page');
  const [{ delivery }, areas] = await Promise.all([getSettings(), getServiceAreas()]);
  const localities = [...new Map(areas.map((a) => [`${a.locality}-${a.pincode}`, a])).values()];
  return (
    <>
      <section>
        <h2>{t('deliveryCharges')}</h2>
        <ul>
          {delivery.freeDeliveryThreshold > 0 ? (
            <>
              <li>{t('freeDeliveryOnOrdersOf', { paise: formatPaise(delivery.freeDeliveryThreshold) })}</li>
              <li>{t('ordersBelowHaveADelivery', { paise: formatPaise(delivery.freeDeliveryThreshold), paise2: formatPaise(delivery.deliveryCharge) })}</li>
            </>
          ) : (
            <li>{t('deliveryIsFreeOnEvery')}</li>
          )}
          {delivery.minimumOrderAmount > 0 && <li>{t('theMinimumOrderValueIs', { paise: formatPaise(delivery.minimumOrderAmount) })}</li>}
          <li>{t('deliveryEligibilityIsCalculatedOn')}</li>
        </ul>
      </section>
      <section>
        <h2>{t('deliveryTime')}</h2>
        <p>{t('youLlReceiveLiveUpdates', { estimatedDeliveryText: delivery.estimatedDeliveryText })}</p>
      </section>
      <section>
        <h2>{t('whereWeDeliver')}</h2>
        {delivery.coverageNote && <p>{delivery.coverageNote}</p>}
        {localities.length > 0 ? (
          <ul className="mt-3">
            {localities.map((a) => (
              <li key={`${a.locality}-${a.pincode}`}>
                {a.locality}, {a.city} — {a.pincode}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3">{t('ourDeliveryAreasAreBeing')}</p>
        )}
      </section>
      <section>
        <h2>{t('paymentOnDelivery')}</h2>
        <p>
          {t.rich('payOurDeliveryTeamBy', { link0: (c) => <Link href="/return-policy" className="underline">{c}</Link> })}</p>
      </section>
    </>
  );
}

export default function ShippingPolicyPage() {
  const t = useTranslations('app.store.shippingPolicy.page');
  return (
    <LegalPage eyebrow={t('policies')} title={t('shipping')} accent="policy">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <ShippingBody />
      </Suspense>
    </LegalPage>
  );
}
