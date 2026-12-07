'use client';

import { useTranslations } from 'next-intl';
import { Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { ProductCardDTO, VariantDTO } from '@jan/shared';
import { ProductCardBuy } from '@/components/product/product-card-buy';
import { WishlistButton } from '@/components/product/wishlist-button';
import { cn } from '@/lib/cn';
import { focusRing, per100g, savingPercent } from './shop-utils';

interface Props {
  product: ProductCardDTO;
  selected: VariantDTO | undefined;
  onPick: (variantId: string) => void;
  priority?: boolean;
}

function compactCount(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k` : String(n);
}

function Photo({ product, sizes, priority, className, keyline = true }: { product: ProductCardDTO; sizes: string; priority?: boolean; className: string; keyline?: boolean }) {
  const [primary, secondary] = product.images;
  return (
    <Link href={`/products/${product.slug}`} tabIndex={-1} aria-hidden className={cn('bg-sand relative block overflow-hidden', className)}>
      {primary ? (
        <>
          <Image
            src={primary.url}
            alt={primary.alt}
            fill
            priority={priority}
            sizes={sizes}
            className={cn(
              'object-cover transition-[scale,opacity] duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none',
              !product.inStock && 'grayscale-[0.7]',
              secondary && 'group-hover:opacity-0',
            )}
          />
          {secondary && (
            <Image src={secondary.url} alt="" fill sizes={sizes} className="object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
          )}
        </>
      ) : (
        <span className="text-herb/50 flex h-full items-center justify-center font-serif text-4xl">{product.name.charAt(0)}</span>
      )}
      {/* The same inset keyline as the counter compartments. */}
      {keyline && <span aria-hidden className="border-paper/55 pointer-events-none absolute inset-2 border" />}
    </Link>
  );
}

function Badges({ product, saving, className }: { product: ProductCardDTO; saving: number; className?: string }) {
  const t = useTranslations('components.shop.shopProduct');
  const base = 'rounded-sm px-2 py-1 text-[11.5px] leading-none font-semibold';
  if (!product.inStock) return <div className={className}><span className={cn(base, 'bg-ink text-paper')}>{t('soldOut')}</span></div>;
  if (!product.isBestSeller && saving <= 0) return null;
  return (
    <div className={cn('flex flex-wrap gap-1', className)}>
      {product.isBestSeller && <span className={cn(base, 'bg-gold text-herb-deep')}>{t('bestSeller')}</span>}
      {saving > 0 && <span className={cn(base, 'bg-herb text-paper')}>{t('off', { saving })}</span>}
    </div>
  );
}

function Name({ product, className }: { product: ProductCardDTO; className: string }) {
  return (
    <h3 className={cn('text-herb-deep leading-[1.15]', className)}>
      <Link href={`/products/${product.slug}`} className={cn('decoration-gold decoration-2 underline-offset-4 hover:underline', focusRing)}>
        {product.name}
      </Link>
    </h3>
  );
}

function Rating({ product }: { product: ProductCardDTO }) {
  const t = useTranslations('components.shop.shopProduct');
  if (product.ratingCount <= 0) return null;
  return (
    <p className="text-ink-soft mt-1.5 flex items-center gap-1 text-[12.5px]">
      <Star className="fill-gold text-gold size-3.5" aria-hidden />
      <span className="font-semibold">{product.ratingAverage.toFixed(1)}</span>
      <span className="text-muted">
        {t('review', { compactCount: compactCount(product.ratingCount), value: product.ratingCount === 1 ? '' : 's' })}</span>
    </p>
  );
}

/** Native radios, so arrow keys and screen readers work without extra code. */
function Packs({ product, selected, onPick, scope }: Pick<Props, 'product' | 'selected' | 'onPick'> & { scope: string }) {
  const t = useTranslations('components.shop.shopProduct');
  if (product.variants.length < 2) return null;
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{t('packSizeFor', { name: product.name })}</legend>
      <div className="flex flex-wrap gap-1 sm:gap-1.5">
        {product.variants.map((v) => (
          <label key={v.id} className={cn('relative', v.inStock ? 'cursor-pointer' : 'cursor-not-allowed')}>
            <input
              type="radio"
              name={`${scope}-${product.id}`}
              className="peer sr-only"
              checked={selected?.id === v.id}
              disabled={!v.inStock}
              onChange={() => onPick(v.id)}
            />
            <span className="border-line-strong text-ink-soft peer-checked:border-herb peer-checked:bg-herb-soft peer-checked:text-herb peer-checked:shadow-[inset_0_0_0_1px_var(--color-herb)] peer-disabled:text-faint peer-focus-visible:outline-herb inline-flex h-9 items-center rounded-full border px-2.5 text-[12.5px] whitespace-nowrap tabular-nums transition-colors peer-checked:font-semibold peer-disabled:line-through peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 sm:px-3">
              {v.packLabel}
              {!v.inStock && <span className="sr-only"> {t('soldOut2')}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function UnitPrice({ product, selected, className }: { product: ProductCardDTO; selected?: VariantDTO; className?: string }) {
  const text = selected && product.variants.length > 1 ? per100g(selected) : null;
  return text ? <p className={cn('text-muted text-[12px] tabular-nums', className)}>{text}</p> : null;
}

/** Price and cart control come from the existing component, so cart behaviour is unchanged. */
function Buy({ product, selected }: Pick<Props, 'product' | 'selected'>) {
  const t = useTranslations('components.shop.shopProduct');
  return (
    <>
      <ProductCardBuy
        product={product}
        selected={selected}
        label={selected ? `${product.name} · ${selected.packLabel}` : product.name}
        editorial={false}
        saving={savingPercent(selected)}
        showPackLabel={product.variants.length === 1}
      />
      {selected?.lowStock && selected.inStock && (
        <p className="text-terracotta mt-2 text-[12px] font-semibold">{t('onlyLeft', { availableQuantity: selected.availableQuantity })}</p>
      )}
    </>
  );
}

export function ProductTile({ product, selected, onPick, priority }: Props) {
  return (
    <article className="group flex min-w-0 flex-col">
      <div className="relative">
        <Photo product={product} priority={priority} className="aspect-[4/5]" sizes="(min-width: 1280px) 24vw, (min-width: 768px) 31vw, 46vw" />
        <Badges product={product} saving={savingPercent(selected)} className="pointer-events-none absolute bottom-4 left-4" />
        <WishlistButton productId={product.id} label={product.name} className="absolute top-4 right-4" />
      </div>
      <div className="flex flex-1 flex-col pt-3.5">
        <Name product={product} className="text-[1.08rem] sm:text-[1.35rem]" />
        {product.shortDescription && (
          <p className="text-muted mt-1.5 line-clamp-2 hidden text-[13.5px] leading-snug sm:[display:-webkit-box]">{product.shortDescription}</p>
        )}
        <Rating product={product} />
        <div className="mt-auto flex flex-col pt-3">
          <Packs product={product} selected={selected} onPick={onPick} scope="tile" />
          <UnitPrice product={product} selected={selected} className="mt-2" />
          <Buy product={product} selected={selected} />
        </div>
      </div>
    </article>
  );
}

/** The first result gets the wide spot: the photograph fills it and a packet-style label sits on top. */
export function ProductSpotlight({ product, selected, onPick, priority }: Props) {
  return (
    <article className="group relative col-span-2 flex min-w-0 flex-col sm:min-h-[28rem]">
      <Photo
        product={product}
        priority={priority}
        className="aspect-[4/3] w-full sm:absolute sm:inset-0 sm:aspect-auto"
        sizes="(min-width: 1280px) 48vw, (min-width: 768px) 64vw, 100vw"
      />
      <Badges product={product} saving={savingPercent(selected)} className="pointer-events-none absolute top-4 left-4" />
      <WishlistButton productId={product.id} label={product.name} className="absolute top-4 right-4" />
      <div className="bg-paper relative mx-3 -mt-12 p-1.5 shadow-[0_22px_40px_-24px_rgb(60_8_18/0.6)] sm:absolute sm:right-4 sm:bottom-4 sm:m-0 sm:w-[min(22rem,calc(100%-2rem))]">
        <div className="border-gold/70 flex flex-col border p-4 sm:p-5">
          {product.category && <p className="text-muted mb-1 text-[13px]">{product.category.name}</p>}
          <Name product={product} className="text-[1.5rem] tracking-[-0.02em] xl:text-[2rem]" />
          {product.shortDescription && <p className="text-ink-soft mt-2 line-clamp-2 text-[14px] leading-snug">{product.shortDescription}</p>}
          <Rating product={product} />
          <div className="flex flex-col pt-3">
            <Packs product={product} selected={selected} onPick={onPick} scope="spot" />
            <UnitPrice product={product} selected={selected} className="mt-2" />
            <Buy product={product} selected={selected} />
          </div>
        </div>
      </div>
    </article>
  );
}

/** One line of the rate list: quick scanning and quick re-ordering. */
export function ProductRow({ product, selected, onPick, priority }: Props) {
  return (
    <article className="group border-line relative grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-1 border-b py-4 sm:grid-cols-[6.5rem_minmax(0,1fr)] lg:grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,17rem)_15rem_2.25rem] lg:gap-x-8">
      <Photo product={product} priority={priority} keyline={false} className="aspect-square self-start lg:self-center" sizes="104px" />
      <div className="min-w-0 self-start pr-11 lg:self-center lg:pr-0">
        <Name product={product} className="text-[1.1rem] sm:text-[1.3rem]" />
        {product.shortDescription && <p className="text-muted mt-1 line-clamp-2 max-w-md text-[13px] leading-snug">{product.shortDescription}</p>}
        <Rating product={product} />
        <Badges product={product} saving={savingPercent(selected)} className="mt-2 inline-flex" />
      </div>
      <div className="col-span-2 mt-2 sm:col-span-1 sm:col-start-2 lg:col-start-auto lg:mt-0">
        <Packs product={product} selected={selected} onPick={onPick} scope="row" />
        <UnitPrice product={product} selected={selected} className="mt-1.5" />
      </div>
      <div className="col-span-2 flex flex-col sm:col-span-1 sm:col-start-2 lg:col-start-auto [&>div]:pt-0">
        <Buy product={product} selected={selected} />
      </div>
      <div className="absolute top-4 right-0 lg:static">
        <WishlistButton productId={product.id} label={product.name} className="relative after:-inset-1" />
      </div>
    </article>
  );
}
