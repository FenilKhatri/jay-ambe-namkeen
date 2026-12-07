'use client';

import { useTranslations } from 'next-intl';
import { Share2, ShoppingBag, ShoppingCart, Truck } from 'lucide-react';
import { useState } from 'react';
import { formatPaise, type ProductDetailDTO, type PublicSettingsDTO } from '@jan/shared';
import { Button, ButtonLink } from '@/components/ui/button';
import { QuantityStepper, RadioGroup } from '@/components/ui/choice';
import { Price } from '@/components/ui/misc';
import { useToast } from '@/components/ui/toast';
import { useShop } from '@/providers/shop-provider';
import { CartControl } from './cart-control';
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
  const variant = product.variants.find((v) => v.id === variantId) ?? initial;
  if (!variant) return <p className="text-muted">{t('thisProductIsCurrentlyUnavailable')}</p>;

  const inCart = quantityOf(variant.id);
  const max = variant.availableQuantity;
  const label = `${product.name} · ${variant.packLabel}`;
  const lineTotal = variant.unitPrice * qty;

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: product.name, text: product.shortDescription, url });
      else {
        await navigator.clipboard.writeText(url);
        toast({ tone: 'success', title: t('linkCopied') });
      }
    } catch {
      /* user dismissed the share sheet */
    }
  };

  return (
    <div className="flex flex-col gap-7">
      <div>
        <Price unitPrice={variant.unitPrice} mrp={variant.price} size="lg" />
        <p className="mt-1 text-[13px] text-muted">{t('inclusiveOfAllTaxesPer', { packLabel: variant.packLabel })}</p>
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

      <div aria-live="polite" className="text-[13px]">
        {!variant.inStock ? (
          <p className="font-medium text-danger">{t('outOfStockCheckBack')}</p>
        ) : variant.lowStock ? (
          <p className="font-medium text-terracotta">{t('onlyPacksLeft', { availableQuantity: variant.availableQuantity })}</p>
        ) : (
          <p className="flex items-center gap-2 text-success">
            <span className="size-1.5 rounded-full bg-success" aria-hidden />  {t('inStockPackedFresh')}</p>
        )}
      </div>

      {inCart > 0 ? (
        <div className="flex flex-col gap-3">
          <p className="text-[13px] font-medium text-success">{t('inYourCart')}</p>
          <div className="flex gap-3">
            <CartControl productId={product.id} variant={variant} label={product.name} className="flex-1" />
            <WishlistButton productId={product.id} label={product.name} variant="outline" />
          </div>
          <ButtonLink href="/checkout" variant="gold" size="lg" pill className="h-12 w-full" icon={<ShoppingBag className="size-4" />}>
            {t('buyNow')}</ButtonLink>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex gap-3">
            <QuantityStepper value={qty} min={1} max={Math.max(1, max)} onChange={setQty} label={t('quantity')} size="lg" />
            <Button size="lg" pill className="h-12 flex-1" disabled={!variant.inStock} loading={busy.has(variant.id)} icon={<ShoppingCart className="size-4" />} onClick={() => void addToCart({ productId: product.id, variantId: variant.id, quantity: qty, label })}>
              {t('addToCart', { value: qty > 1 ? ` · ${formatPaise(lineTotal)}` : '' })}</Button>
            <WishlistButton productId={product.id} label={product.name} variant="outline" />
          </div>
          <Button variant="gold" size="lg" pill className="h-12 w-full" icon={<ShoppingBag className="size-4" />} disabled={!variant.inStock || busy.has(variant.id)} onClick={() => void addToCart({ productId: product.id, variantId: variant.id, quantity: qty, label, buyNow: true })}>
            {t('buyNow')}</Button>
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-paper p-5 text-[14px]">
        <p className="flex items-start gap-3">
          <Truck className="mt-0.5 size-4 shrink-0 text-herb" strokeWidth={1.6} />
          <span>
            {delivery.freeDeliveryThreshold > 0 ? (
              <>
                {t.rich('freeDeliveryOnOrdersOf', { strong0: (c) => <strong className="font-medium">{c}</strong>, paise: formatPaise(delivery.freeDeliveryThreshold), paise2: formatPaise(delivery.deliveryCharge) })}</>
            ) : (
              <strong className="font-medium">{t('freeDeliveryOnEveryOrder')}</strong>
            )}
            <span className="mt-1 block text-muted">{t('payByUpiQrOr', { estimatedDeliveryText: delivery.estimatedDeliveryText })}</span>
          </span>
        </p>
        {delivery.coverageNote && <p className="border-t border-line pt-3 text-[13px] text-muted">{delivery.coverageNote}</p>}
      </div>

      <button type="button" onClick={() => void share()} className="inline-flex w-fit items-center gap-2 text-[13px] text-muted hover:text-ink">
        <Share2 className="size-4" />  {t('shareThisProduct')}</button>
    </div>
  );
}
