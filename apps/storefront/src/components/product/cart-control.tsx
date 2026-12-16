'use client';

import { useTranslations } from 'next-intl';
import { ShoppingCart } from 'lucide-react';
import type { VariantDTO } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { QuantityStepper } from '@/components/ui/choice';
import { cn } from '@/lib/cn';
import { useShop } from '@/providers/shop-provider';

interface CartControlProps {
  productId: string;
  variant: Pick<VariantDTO, 'id' | 'packLabel' | 'inStock' | 'availableQuantity'>;
  label: string;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * "Add to cart" that turns into a live stepper once the pack is in the cart. The quantity
 * always comes from the server cart, so every card, the product page and the cart agree.
 */
export function CartControl({ productId, variant, label, size = 'md', className }: CartControlProps) {
  const t = useTranslations('components.product.cartControl');
  const { quantityOf, addToCart, setQuantity, busy } = useShop();
  const qty = quantityOf(variant.id);
  const pending = busy.has(variant.id);
  const h = size === 'sm' ? 'h-10' : 'h-12';

  if (!variant.inStock) {
    return <div className={cn('flex items-center justify-center rounded-lg border border-line text-[14px] font-medium text-muted', h, className ?? 'w-full')}>{t('currentlySoldOut')}</div>;
  }
  if (qty === 0) {
    return (
      <Button variant="primary" className={cn(h, className ?? 'w-full')} loading={pending} icon={<ShoppingCart className="size-4" />} onClick={() => void addToCart({ productId, variantId: variant.id, quantity: 1, label: `${label} · ${variant.packLabel}` })}>
        {t('addToCart')}</Button>
    );
  }
  return (
    <QuantityStepper
      className={cn(h, className ?? 'w-full')}
      size={size === 'sm' ? 'sm' : 'lg'}
      value={qty}
      min={0}
      max={variant.availableQuantity}
      busy={pending}
      label={t('quantityOf', { label, packLabel: variant.packLabel })}
      removeLabel="Remove from cart"
      onChange={(q) => void setQuantity(variant.id, q)}
    />
  );
}
