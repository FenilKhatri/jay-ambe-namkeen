'use client';

import { useTranslations } from 'next-intl';
import { ShoppingCart } from 'lucide-react';
import type { ProductCardDTO } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { QuantityStepper } from '@/components/ui/choice';
import { money } from '@/lib/format';
import { useShop } from '@/providers/shop-provider';

/** Price line plus "Add to Cart", which becomes a live cart counter once the pack is in the cart. */
export function ProductCardBuy({
  product,
  selected,
  label,
  editorial,
  saving,
  showPackLabel,
}: {
  product: ProductCardDTO;
  selected: ProductCardDTO['variants'][number] | undefined;
  label: string;
  editorial: boolean;
  saving: number;
  showPackLabel: boolean;
}) {
  const t = useTranslations('components.product.productCardBuy');
  const { quantityOf, addToCart, setQuantity, busy } = useShop();
  const inCart = selected ? quantityOf(selected.id) : 0;
  const pending = selected ? busy.has(selected.id) : false;

  return (
    <div
      className={
        editorial
          ? 'mt-auto flex flex-col gap-4 pt-2'
          : 'mt-auto flex flex-wrap items-end justify-between gap-x-2 gap-y-3 pt-3.5'
      }
    >
      {selected && (
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span
            className={
              editorial
                ? 'text-[15px] leading-none font-semibold text-[#35291F] tabular-nums'
                : 'text-herb text-[1.3rem] leading-none font-bold tabular-nums sm:text-[1.4rem]'
            }
          >
            {money(selected.unitPrice)}
          </span>
          {saving > 0 && (
            <span className="text-faint text-[13px] tabular-nums line-through">
              <span className="sr-only">{t('regularPrice')}</span>
              {money(selected.price)}
            </span>
          )}
          {showPackLabel && <span className="text-muted text-[12.5px]">{selected.packLabel}</span>}
        </p>
      )}

      {!selected || !selected.inStock ? (
        <span className="text-muted text-[13px] font-medium">{t('currentlySoldOut')}</span>
      ) : inCart > 0 ? (
        <QuantityStepper
          size="sm"
          tone="solid"
          className={editorial ? 'h-10 w-full' : 'h-9 w-[118px] max-sm:w-full'}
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
          variant={editorial ? 'outline' : 'primary'}
          pill={!editorial}
          className={
            editorial
              ? 'h-10! w-full rounded-none! text-[11px]! tracking-[0.2em]! uppercase'
              : 'h-9 px-4 max-sm:w-full'
          }
          loading={pending}
          icon={editorial ? undefined : <ShoppingCart className="size-4" />}
          onClick={() =>
            void addToCart({
              productId: product.id,
              variantId: selected.id,
              quantity: 1,
              label,
            })
          }
        >
          {t('addToCart')}</Button>
      )}
    </div>
  );
}
