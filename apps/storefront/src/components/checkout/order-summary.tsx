import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import type { PricingBreakdown } from '@jan/shared';
import { cn } from '@/lib/cn';
import { money } from '@/lib/format';

/** Totals table shared by cart, checkout and order pages. Figures always come from the API. */
export function PricingSummary({ pricing, couponCode, className }: { pricing: PricingBreakdown; couponCode?: string | null; className?: string }) {
  const L = useLabel();
  const t = useTranslations('components.checkout.orderSummary');
  const rows: { label: string; value: string; tone?: 'discount' }[] = [{ label: t('itemsMrp'), value: money(pricing.mrpTotal) }];
  if (pricing.productDiscount > 0) rows.push({ label: t('productDiscounts'), value: `− ${money(pricing.productDiscount)}`, tone: 'discount' });
  rows.push({ label: t('subtotal'), value: money(pricing.merchandiseSubtotal) });
  if (pricing.couponDiscount > 0) rows.push({ label: t('coupon', { value: couponCode ? ` (${couponCode})` : '' }), value: `− ${money(pricing.couponDiscount)}`, tone: 'discount' });
  rows.push({ label: t('delivery'), value: pricing.deliveryCharge === 0 ? 'Free' : money(pricing.deliveryCharge) });

  return (
    <dl className={cn('flex flex-col gap-3 text-[15px]', className)}>
      {rows.map((r) => (
        <div key={r.label} className="flex justify-between gap-4">
          <dt className="text-muted">{L(r.label)}</dt>
          <dd className={cn('tabular-nums', r.tone === 'discount' ? 'text-success' : 'text-ink')}>{r.value}</dd>
        </div>
      ))}
      <div className="mt-2 flex items-baseline justify-between border-t border-line pt-4">
        <dt className="font-serif text-xl">{t('total')}</dt>
        <dd className="font-serif text-2xl tabular-nums">{money(pricing.total)}</dd>
      </div>
    </dl>
  );
}

export function FreeDeliveryMeter({ subtotal, threshold, charge }: { subtotal: number; threshold: number; charge: number }) {
  const t = useTranslations('components.checkout.orderSummary');
  if (threshold <= 0) return null;
  const remaining = Math.max(0, threshold - subtotal);
  const pct = Math.min(100, Math.round((subtotal / threshold) * 100));
  return (
    <div className="rounded-2xl border border-line bg-paper p-5">
      <p className="text-[14px] text-ink-soft" aria-live="polite">
        {remaining === 0 ? (
          <>
            <strong className="font-medium text-success">{t('youVeUnlockedFreeDelivery')}</strong>
          </>
        ) : (
          <>
            {t('add')} <strong className="font-medium text-ink">{money(remaining)}</strong>  {t('moreForFreeDelivery')} <span className="text-muted">{t('otherwise', { money: money(charge) })}</span>.
          </>
        )}
      </p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={t('progressToFreeDelivery')}>
        <div className="h-full rounded-full bg-[linear-gradient(90deg,var(--color-herb),var(--color-gold))] transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
