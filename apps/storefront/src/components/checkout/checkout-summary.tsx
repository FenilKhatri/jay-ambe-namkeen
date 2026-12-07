'use client';

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import type { CartDTO } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { money } from '@/lib/format';
import { FreeDeliveryMeter, PricingSummary } from './order-summary';

export function CheckoutSummary({
  cart,
  error,
  placing,
  disabled,
  onPlace,
}: {
  cart: CartDTO;
  error: string | null;
  placing: boolean;
  disabled: boolean;
  onPlace: () => void;
}) {
  const t = useTranslations('components.checkout.checkoutSummary');
  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="rounded-2xl border border-line bg-paper p-6 shadow-[0_30px_60px_-44px_rgb(60_40_10/0.5)] md:p-7">
        <h2 className="mb-5 text-[1.7rem]">{t('yourOrder')}</h2>
        <ul className="mb-6 flex max-h-72 flex-col gap-4 overflow-y-auto pr-1">
          {cart.items.map((i) => (
            <li key={i.id} className="flex gap-3">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-cream">
                {i.image && <Image src={i.image.url} alt={i.image.alt} fill sizes="56px" className="object-cover" />}
                <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-ink text-[10px] font-semibold text-paper">{i.quantity}</span>
              </div>
              <div className="min-w-0 flex-1 text-[14px]">
                <p className="truncate font-medium">{i.name}</p>
                <p className="text-muted">{i.packLabel}</p>
                {i.issue && <p className="text-[12px] text-danger">{t('needsAttentionInCart')}</p>}
              </div>
              <p className="text-[14px] tabular-nums">{money(i.lineTotal)}</p>
            </li>
          ))}
        </ul>
        <PricingSummary pricing={cart.pricing} couponCode={cart.coupon?.code} />
        <div className="mt-5">
          <FreeDeliveryMeter subtotal={cart.pricing.merchandiseSubtotal} threshold={cart.deliveryRules.freeDeliveryThreshold} charge={cart.deliveryRules.deliveryCharge} />
        </div>
        {error && (
          <p role="alert" className="mt-5 rounded-xl bg-terracotta-soft px-3 py-2.5 text-[14px] text-danger">
            {error}
          </p>
        )}
        <Button size="lg" pill className="mt-6 h-12 w-full" loading={placing} disabled={disabled} onClick={onPlace}>
          {t('placeOrder', { money: money(cart.pricing.total) })}</Button>
        {!cart.canCheckout && (
          <p className="mt-3 text-[13px] text-danger">
            {t.rich('someItemsNeedAttentionReview', { link0: (c) => <Link href="/cart" className="underline">{c}</Link> })}</p>
        )}
        <p className="mt-4 text-center text-[12px] leading-relaxed text-muted">{t('finalPricesDeliveryChargeAnd')}</p>
      </div>
    </aside>
  );
}
