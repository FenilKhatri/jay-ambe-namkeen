import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import type { ProductCardDTO } from '@jan/shared';
import { cn } from '@/lib/cn';
import { WishlistButton } from './wishlist-button';

const SIZES = '(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw';

/** Square photograph on a chalk ground (so mixed photography still lines up), badges and wishlist. */
export function ProductCardMedia({
  product,
  href,
  priority,
  saving,
}: {
  product: ProductCardDTO;
  href: string;
  priority: boolean;
  saving: number;
}) {
  const t = useTranslations('components.product.productCardMedia');
  const [primary, secondary] = product.images;
  const badge = 'rounded-[6px] px-2 py-1 text-[12.5px] leading-none font-semibold';

  return (
    <div className="relative">
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden
        className="bg-cream relative block aspect-square overflow-hidden rounded-[18px]"
      >
        {primary ? (
          <>
            <Image
              src={primary.url}
              alt={primary.alt}
              fill
              priority={priority}
              sizes={SIZES}
              className={cn(
                'object-cover transition-[opacity,scale] duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none',
                secondary && 'group-hover:opacity-0',
                !product.inStock && 'opacity-60 grayscale-[0.6]',
              )}
            />
            {secondary && product.inStock && (
              <Image
                src={secondary.url}
                alt=""
                fill
                sizes={SIZES}
                className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 motion-reduce:transition-none"
              />
            )}
          </>
        ) : (
          <span className="text-faint flex h-full items-center justify-center text-4xl font-semibold">
            {product.name.charAt(0)}
          </span>
        )}
      </Link>
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-start gap-1.5">
        {!product.inStock && <span className={cn(badge, 'bg-ink text-paper')}>{t('soldOut')}</span>}
        {product.inStock && product.isBestSeller && (
          <span className={cn(badge, 'bg-gold text-ink')}>{t('bestSeller')}</span>
        )}
        {product.inStock && saving > 0 && (
          <span className={cn(badge, 'bg-paper text-terracotta')}>{t('off', { saving })}</span>
        )}
      </div>
      <WishlistButton
        productId={product.id}
        label={product.name}
        className="absolute top-2.5 right-2.5"
      />
    </div>
  );
}
