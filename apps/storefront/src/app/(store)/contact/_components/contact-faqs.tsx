import { useTranslations } from 'next-intl';
import { Clock } from 'lucide-react';
import { formatPaise, type PublicSettingsDTO } from '@jan/shared';

export function ContactFaqs({ delivery, policy }: Pick<PublicSettingsDTO, 'delivery' | 'policy'>) {
  const t = useTranslations('app.store.contact.components.contactFaqs');
  // Answers are generated from live store settings so they never go out of date.
  const faqs = [
    {
      q: t('deliveryCostQ'),
      a: delivery.freeDeliveryThreshold > 0 ? t('deliveryCostThreshold', { threshold: formatPaise(delivery.freeDeliveryThreshold), charge: formatPaise(delivery.deliveryCharge) }) : t('deliveryCostFree'),
    },
    { q: t('whereQ'), a: `${delivery.coverageNote || t('whereDefault')} ${t('whereConfirm')}` },
    { q: t('payQ'), a: t('payA') },
    {
      q: t('wrongQ'),
      a: policy.allowReturns || policy.allowReplacements ? t('wrongA', { hours: policy.returnWindowHours, kind: policy.allowReplacements ? 'replacement' : 'return' }) : t('wrongContact'),
    },
  ];

  return (
    <section className="border-t border-line bg-cream/60 py-14 md:py-20">
      <div className="container-page grid gap-10 lg:grid-cols-[0.8fr_1.4fr]">
        <div>
          <h2 className="text-[2rem] leading-tight md:text-[2.5rem]">
            {t.rich('goodToKnow', { em0: (c) => <em className="text-gold-deep">{c}</em> })}</h2>
          <p className="mt-3 flex items-center gap-2 text-[14px] text-muted">
            <Clock className="size-4" /> {delivery.estimatedDeliveryText}
          </p>
        </div>
        <div className="divide-y divide-line rounded-2xl border border-line bg-paper">
          {faqs.map((f) => (
            <details key={f.q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-[1.2rem] text-ink">
                {f.q}
                <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line-strong text-lg text-gold-deep transition-transform duration-300 group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="pt-3 text-[15px] leading-relaxed text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
