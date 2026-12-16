'use client';

import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import type { ProductCardDTO } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { QuantityStepper } from '@/components/ui/choice';
import { money } from '@/lib/format';
import { useShop } from '@/providers/shop-provider';

/** Price, then "Add", which turns into a live cart stepper once the pack is in the cart. */
export function ProductCardBuy({
  product,
  selected,
  label,
  saving,
}: {
  product: ProductCardDTO;
  selected: ProductCardDTO['variants'][number] | undefined;
  label: string;
  saving: number;
}) {
  const t = useTranslations('components.product.productCardBuy');
  const { quantityOf, addToCart, setQuantity, busy } = useShop();
  const inCart = selected ? quantityOf(selected.id) : 0;
  const pending = selected ? busy.has(selected.id) : false;

  return (
    <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 pt-3">
      {selected && (
        <p className="flex items-baseline gap-2">
          <span className="text-ink text-[18px] leading-none font-semibold tabular-nums">
            {money(selected.unitPrice)}
          </span>
          {saving > 0 && (
            <span className="text-muted text-[14px] tabular-nums line-through">
              <span className="sr-only">{t('regularPrice')}</span>
              {money(selected.price)}
            </span>
          )}
        </p>
      )}

      {!selected || !selected.inStock ? (
        <span className="text-muted text-[14px] font-medium">{t('currentlySoldOut')}</span>
      ) : inCart > 0 ? (
        <QuantityStepper
          size="sm"
          tone="solid"
          className="w-[116px] max-sm:w-full"
          value={inCart}
          min={0}
          max={selected.availableQuantity}
          busy={pending}
          label={t('inCart', { label })}
          removeLabel="Remove from cart"
          onChange={(q) => void setQuantity(selected.id, q)}
        />
      ) : (
        <Button
          size="sm"
          className="max-sm:w-full"
          loading={pending}
          icon={<Plus className="size-4" strokeWidth={2.2} />}
          aria-label={t('addLabelToCart', { label })}
          onClick={() =>
            void addToCart({ productId: product.id, variantId: selected.id, quantity: 1, label })
          }
        >
          {t('add')}
        </Button>
      )}
    </div>
  );
}
