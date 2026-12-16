import { useTranslations } from 'next-intl';
import { formatPaise, type PublicSettingsDTO } from '@jan/shared';
import { DeliveryCheck } from '@/components/product/delivery-check';

/** Delivery area, timing, charges and payment in one place, with a pincode check. */
export function DeliveryBand({ delivery }: { delivery: PublicSettingsDTO['delivery'] }) {
  const t = useTranslations('components.home.deliveryBand');
  const facts = [
    delivery.estimatedDeliveryText,
    delivery.freeDeliveryThreshold > 0
      ? t('freeOver', {
          threshold: formatPaise(delivery.freeDeliveryThreshold),
          charge: formatPaise(delivery.deliveryCharge),
        })
      : t('alwaysFree'),
    t('payment'),
  ].filter(Boolean);
  return (
    <section aria-labelledby="home-delivery" className="py-16 md:py-24">
      <div className="container-page">
        <div className="bg-herb text-paper grid gap-10 rounded-[28px] px-6 py-10 sm:px-10 md:py-14 lg:grid-cols-2 lg:gap-16 lg:px-14">
          <div>
            <h2 id="home-delivery" className="text-[clamp(2.5rem,4.4vw,3.8rem)]">
              {t('title')}
            </h2>
            {delivery.coverageNote && (
              <p className="text-paper/75 mt-4 max-w-md text-[17px] leading-relaxed">
                {delivery.coverageNote}
              </p>
            )}
            <DeliveryCheck tone="dark" className="mt-7 max-w-md" />
          </div>
          <ul className="divide-paper/15 border-paper/15 divide-y self-end border-y">
            {facts.map((f) => (
              <li key={f} className="py-4 text-[17px]">
                {f}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
