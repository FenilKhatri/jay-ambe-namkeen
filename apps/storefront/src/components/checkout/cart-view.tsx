'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { AlertTriangle, ShoppingBag, Trash2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import type { CartDTO, CartItemDTO } from '@jan/shared';
import { Button, ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/misc';
import { Skeleton } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { money } from '@/lib/format';
import { loginUrl } from '@/lib/pending-action';
import { useSession } from '@/providers/session-provider';
import { useShop } from '@/providers/shop-provider';
import { CartControl } from '@/components/product/cart-control';
import { FreeDeliveryMeter, PricingSummary } from './order-summary';

const ISSUE_TEXT: Record<NonNullable<CartItemDTO['issue']>, string> = {
  unavailable: 'No longer available — please remove it.',
  out_of_stock: 'Out of stock — please remove it.',
  insufficient_stock: 'Not enough stock for this quantity.',
};

function CartLine({ item }: { item: CartItemDTO }) {
  const L = useLabel();
  const t = useTranslations('components.checkout.cartView');
  const { setQuantity, busy } = useShop();
  return (
    <li className="border-line flex gap-4 border-b py-5 first:pt-0 sm:gap-6">
      <Link
        href={`/products/${item.slug}`}
        className="bg-cream relative aspect-square w-24 shrink-0 overflow-hidden rounded-xl sm:w-28"
      >
        {item.image && (
          <Image
            src={item.image.url}
            alt={item.image.alt}
            fill
            sizes="112px"
            className="object-cover"
          />
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/products/${item.slug}`}
              className="hover:text-herb text-[17px] leading-snug font-semibold transition-colors"
            >
              {item.name}
            </Link>
            <p className="text-muted mt-0.5 text-[14.5px]">
              {t('packEach', { packLabel: item.packLabel, money: money(item.unitPrice) })}</p>
          </div>
          <p className="text-ink shrink-0 text-[17px] font-semibold tabular-nums">
            {money(item.lineTotal)}
          </p>
        </div>
        {item.issue && (
          <p role="alert" className="text-danger flex items-center gap-1.5 text-[13px] font-medium">
            <AlertTriangle className="size-4" /> {L(ISSUE_TEXT[item.issue])}
            {item.issue === 'insufficient_stock' &&
              item.availableQuantity > 0 &&
              t('onlyAvailable', { availableQuantity: item.availableQuantity })}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 pt-1">
          {item.issue === 'unavailable' || item.issue === 'out_of_stock' ? (
            <span />
          ) : item.issue === 'insufficient_stock' ? (
            <Button
              size="sm"
              pill
              variant="outline"
              onClick={() => void setQuantity(item.variantId, item.availableQuantity)}
            >
              {t('changeTo', { availableQuantity: item.availableQuantity })}</Button>
          ) : (
            <CartControl
              productId={item.productId}
              variant={{
                id: item.variantId,
                packLabel: item.packLabel,
                inStock: true,
                availableQuantity: item.availableQuantity,
              }}
              label={item.name}
              size="sm"
              className="w-[124px]"
            />
          )}
          <button
            type="button"
            onClick={() => void setQuantity(item.variantId, 0)}
            disabled={busy.has(item.variantId)}
            className="text-muted hover:text-danger inline-flex items-center gap-1.5 text-[13px]"
          >
            <Trash2 className="size-4" />  {t('remove')}</button>
        </div>
      </div>
    </li>
  );
}

function CouponBox({ cart }: { cart: CartDTO }) {
  const t = useTranslations('components.checkout.cartView');
  const { setCart } = useShop();
  const { toast } = useToast();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const apply = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setError(null);
    try {
      setCart(
        await api<CartDTO>('/account/cart/coupon', { method: 'POST', body: { code: code.trim() } }),
      );
      setCode('');
      toast({ tone: 'success', title: t('couponApplied') });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      setCart(await api<CartDTO>('/account/cart/coupon', { method: 'DELETE' }));
    } finally {
      setBusy(false);
    }
  };

  if (cart.coupon) {
    return (
      <div className="border-herb/50 bg-herb-soft/60 flex items-center justify-between rounded-xl border border-dashed px-4 py-3 text-[14px]">
        <span>
          <strong className="font-medium">{cart.coupon.code}</strong>  {t('appliedYouSave')}{' '}
          {money(cart.coupon.discount)}
        </span>
        <button
          type="button"
          onClick={() => void remove()}
          disabled={busy}
          className="text-[13px] underline underline-offset-4"
        >
          {t('remove')}</button>
      </div>
    );
  }
  return (
    <form onSubmit={(e) => void apply(e)} className="flex flex-col gap-2">
      <label htmlFor="coupon" className="text-ink-soft text-[13px] font-medium">
        {t('couponCode')}</label>
      <div className="flex gap-2">
        <input
          id="coupon"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          aria-invalid={Boolean(error || cart.couponError)}
          className="border-line-strong/70 bg-paper placeholder:text-faint h-11 min-w-0 flex-1 rounded-full border px-5 text-[15px] tracking-wider uppercase placeholder:tracking-normal placeholder:normal-case"
          placeholder={t('enterCode')}
        />
        <Button type="submit" variant="outline" pill loading={busy}>
          {t('apply')}</Button>
      </div>
      {(error || cart.couponError) && (
        <p role="alert" className="text-danger text-[13px]">
          {error ?? cart.couponError}
        </p>
      )}
    </form>
  );
}

export function CartView() {
  const t = useTranslations('components.checkout.cartView');
  const { cart, cartLoading } = useShop();
  const { user } = useSession();
  if (!cart && cartLoading) {
    return (
      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <Skeleton className="h-80" />
        <Skeleton className="h-72" />
      </div>
    );
  }
  if (!cart || cart.items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag className="size-8" strokeWidth={1.3} />}
        title={t('yourCartIsEmpty')}
        description={t('freshWafersAndNamkeenAre')}
        action={
          <ButtonLink href="/products">
            {t('startShopping')}
          </ButtonLink>
        }
      />
    );
  }
  const blocked = cart.items.some((i) => i.issue);
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
      <section aria-label={t('itemsInYourCart')}>
        <ul className="flex flex-col">
          {cart.items.map((item) => (
            <CartLine key={item.id} item={item} />
          ))}
        </ul>
        <Link
          href="/products"
          className="text-ink-soft hover:text-herb mt-6 inline-flex items-center gap-2 text-[14px] transition-colors"
        >
          {t('continueShopping')}</Link>
      </section>

      <aside className="flex flex-col gap-5 lg:sticky lg:top-24 lg:self-start">
        <FreeDeliveryMeter
          subtotal={cart.pricing.merchandiseSubtotal}
          threshold={cart.deliveryRules.freeDeliveryThreshold}
          charge={cart.deliveryRules.deliveryCharge}
        />
        <div className="bg-cream rounded-[20px] p-6 md:p-7">
          <h2 className="mb-5 text-[1.6rem]">{t('orderSummary')}</h2>
          <PricingSummary pricing={cart.pricing} couponCode={cart.coupon?.code} />
          <div className="mt-6">
            {user ? <CouponBox cart={cart} /> : <p className="text-muted text-[14px]">{t('couponsAfterSignIn')}</p>}
          </div>
          {user ? (
            <ButtonLink
              href="/checkout"
              size="lg"
              className={`mt-6 w-full ${!cart.canCheckout ? 'pointer-events-none opacity-50' : ''}`}
              aria-disabled={!cart.canCheckout}
            >
              {t('proceedToCheckout')}
            </ButtonLink>
          ) : (
            <>
              <ButtonLink
                href={loginUrl('/checkout')}
                size="lg"
                className={`mt-6 w-full ${!cart.canCheckout ? 'pointer-events-none opacity-50' : ''}`}
                aria-disabled={!cart.canCheckout}
              >
                {t('signInToCheckOut')}
              </ButtonLink>
              <p className="text-muted mt-3 text-center text-[14px]">
                {t('newHere')}{' '}
                <Link href={`/register?returnTo=${encodeURIComponent('/checkout')}`} className="text-herb font-semibold underline underline-offset-4">
                  {t('createAnAccount')}
                </Link>
              </p>
            </>
          )}
          {blocked && (
            <p className="text-danger mt-3 text-[13px]">
              {t('pleaseResolveTheHighlightedItems')}</p>
          )}
          <p className="text-muted mt-4 text-center text-[13px]">
            {t('payOnDeliveryUpiQr')}</p>
        </div>
      </aside>
    </div>
  );
}
