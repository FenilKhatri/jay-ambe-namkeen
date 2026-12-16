'use client';

import { useTranslations } from 'next-intl';
import { Share2, ShoppingBag } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { formatPaise, type ProductDetailDTO, type PublicSettingsDTO } from '@jan/shared';
import { Button, ButtonLink } from '@/components/ui/button';
import { QuantityStepper, RadioGroup } from '@/components/ui/choice';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/cn';
import { money } from '@/lib/format';
import { useShop } from '@/providers/shop-provider';
import { CartControl } from './cart-control';
import { DeliveryCheck } from './delivery-check';
import { WishlistButton } from './wishlist-button';

interface Props {
  product: ProductDetailDTO;
  delivery: PublicSettingsDTO['delivery'];
}

export function PurchasePanel({ product, delivery }: Props) {
  const t = useTranslations('components.product.purchasePanel');
  const { addToCart, quantityOf, busy } = useShop();
  const { toast } = useToast();
  const initial = product.variants.find((v) => v.inStock) ?? product.variants[0];
  const [variantId, setVariantId] = useState(initial?.id);
  const [qty, setQty] = useState(1);
  const actions = useRef<HTMLDivElement>(null);
  const [actionsHidden, setActionsHidden] = useState(false);
  const variant = product.variants.find((v) => v.id === variantId) ?? initial;

  // The phone bar appears once the main buttons have scrolled up out of view. A scroll check
  // rather than an IntersectionObserver: a fast fling can jump straight past the buttons.
  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const el = actions.current;
      if (el) setActionsHidden(el.getBoundingClientRect().bottom < 0);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  if (!variant) return <p className="text-muted">{t('thisProductIsCurrentlyUnavailable')}</p>;

  const inCart = quantityOf(variant.id);
  const max = variant.availableQuantity;
  const label = `${product.name}, ${variant.packLabel}`;
  const saving = variant.price - variant.unitPrice;
  const add = (buyNow = false) =>
    void addToCart({ productId: product.id, variantId: variant.id, quantity: qty, label, buyNow });

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share)
        await navigator.share({ title: product.name, text: product.shortDescription, url });
      else {
        await navigator.clipboard.writeText(url);
        toast({ tone: 'success', title: t('linkCopied') });
      }
    } catch {
      /* user dismissed the share sheet */
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-ink text-[2rem] leading-none font-semibold tabular-nums">
            {money(variant.unitPrice)}
          </span>
          {saving > 0 && (
            <>
              <span className="text-muted text-[17px] tabular-nums line-through">
                <span className="sr-only">{t('regularPrice')}</span>
                {money(variant.price)}
              </span>
              <span className="bg-terracotta-soft text-terracotta rounded-[6px] px-2 py-1 text-[13.5px] font-semibold">
                {t('youSave', { amount: money(saving) })}
              </span>
            </>
          )}
        </p>
        <p className="text-muted mt-2 text-[14.5px]">
          {t('perPackInclTaxes', { packLabel: variant.packLabel })}
        </p>
      </div>

      {product.variants.length > 1 && (
        <RadioGroup
          name="variant"
          legend={t('chooseAPackSize')}
          variant="card"
          columns={3}
          value={variant.id}
          onChange={(id) => {
            setVariantId(id);
            setQty(1);
          }}
          options={product.variants.map((v) => ({
            value: v.id,
            label: v.packLabel,
            description: v.inStock ? formatPaise(v.unitPrice) : t('soldOut'),
            disabled: !v.inStock,
          }))}
        />
      )}

      <div aria-live="polite" className="text-[14.5px]">
        {!variant.inStock ? (
          <p className="text-danger font-medium">{t('outOfStockCheckBack')}</p>
        ) : variant.lowStock ? (
          <p className="text-terracotta font-medium">
            {t('onlyPacksLeft', { availableQuantity: variant.availableQuantity })}
          </p>
        ) : (
          <p className="text-success flex items-center gap-2">
            <span className="bg-success size-2 rounded-full" aria-hidden />
            {t('inStockPackedFresh')}
          </p>
        )}
      </div>

      <div ref={actions} className="flex flex-col gap-3">
        {inCart > 0 ? (
          <>
            <div className="flex gap-3">
              <CartControl
                productId={product.id}
                variant={variant}
                label={product.name}
                className="flex-1"
              />
              <WishlistButton productId={product.id} label={product.name} variant="outline" />
            </div>
            <ButtonLink
              href="/cart"
              variant="gold"
              size="lg"
              className="w-full"
              icon={<ShoppingBag className="size-[18px]" />}
            >
              {t('viewCartAndCheckout')}
            </ButtonLink>
          </>
        ) : (
          <>
            <div className="flex gap-3">
              <QuantityStepper
                value={qty}
                min={1}
                max={Math.max(1, max)}
                onChange={setQty}
                label={t('quantity')}
                size="lg"
              />
              <Button
                size="lg"
                className="flex-1"
                disabled={!variant.inStock}
                loading={busy.has(variant.id)}
                onClick={() => add()}
              >
                {t('addToCartTotal', { total: money(variant.unitPrice * qty) })}
              </Button>
              <WishlistButton productId={product.id} label={product.name} variant="outline" />
            </div>
            <Button
              variant="gold"
              size="lg"
              className="w-full"
              disabled={!variant.inStock || busy.has(variant.id)}
              onClick={() => add(true)}
            >
              {t('buyNow')}
            </Button>
          </>
        )}
      </div>

      <div className="bg-cream rounded-[18px] p-5">
        <p className="text-ink text-[16px] font-semibold">{t('checkDelivery')}</p>
        <p className="text-muted mt-1 mb-3 text-[14.5px] leading-snug">
          {delivery.freeDeliveryThreshold > 0
            ? t('deliverySummary', {
                estimate: delivery.estimatedDeliveryText,
                threshold: formatPaise(delivery.freeDeliveryThreshold),
                charge: formatPaise(delivery.deliveryCharge),
              })
            : delivery.estimatedDeliveryText}
        </p>
        <DeliveryCheck />
      </div>

      <button
        type="button"
        onClick={() => void share()}
        className="text-muted hover:text-ink inline-flex w-fit items-center gap-2 text-[14.5px]"
      >
        <Share2 className="size-4" />
        {t('shareThisProduct')}
      </button>

      {/* Phone-only bar: the price and the cart action stay within thumb's reach while reading. */}
      <div
        inert={!actionsHidden}
        className={cn(
          'border-line bg-paper/95 fixed inset-x-0 bottom-0 z-40 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md transition-transform duration-200 motion-reduce:transition-none lg:hidden',
          actionsHidden ? 'translate-y-0' : 'translate-y-full',
        )}
      >
        <div className="mx-auto flex max-w-xl items-center gap-3">
          {product.images[0] && (
            <span className="bg-cream relative size-12 shrink-0 overflow-hidden rounded-[10px]">
              <Image
                src={product.images[0].url}
                alt=""
                fill
                sizes="48px"
                className="object-cover"
              />
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="text-ink block truncate text-[15px] font-semibold">
              {product.name}
            </span>
            <span className="flex gap-2 text-[14px] tabular-nums">
              <span className="text-ink font-semibold">{money(variant.unitPrice)}</span>
              <span className="text-muted">{variant.packLabel}</span>
            </span>
          </span>
          {inCart > 0 ? (
            <CartControl
              productId={product.id}
              variant={variant}
              label={product.name}
              size="sm"
              className="w-[124px] flex-none"
            />
          ) : (
            <Button
              className="flex-none"
              disabled={!variant.inStock}
              loading={busy.has(variant.id)}
              onClick={() => add()}
            >
              {variant.inStock ? t('addToCartShort') : t('soldOut')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
