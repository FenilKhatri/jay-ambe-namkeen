import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import type { ProductCardDTO } from '@jan/shared';
import { cn } from '@/lib/cn';
import { WishlistButton } from './wishlist-button';

/** Product tile photograph (with hover swap), status badges and wishlist toggle. */
export function ProductCardMedia({
  product,
  href,
  priority,
  editorial,
  saving,
}: {
  product: ProductCardDTO;
  href: string;
  priority: boolean;
  editorial: boolean;
  saving: number;
}) {
  const t = useTranslations('components.product.productCardMedia');
  const [primary, secondary] = product.images;
  const badge = (tone: string) =>
    editorial
      ? 'bg-[#F5F0E8] px-2.5 py-1 text-[11px] font-semibold tracking-[0.16em] text-[#35291F] uppercase'
      : cn('rounded-full px-3 py-1 text-[11.5px] font-semibold', tone);

  return (
    <div className={cn('relative overflow-hidden', editorial ? 'bg-[#E9E1D5]' : 'bg-cream')}>
      <Link
        href={href}
        className={cn('relative block', editorial ? 'aspect-[4/5]' : 'aspect-[33/20]')}
        tabIndex={-1}
        aria-hidden
      >
        {primary ? (
          <>
            <Image
              src={primary.url}
              alt={primary.alt}
              fill
              priority={priority}
              sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw"
              className={cn(
                'object-cover transition-[transform,opacity] duration-700 ease-out group-hover:scale-[1.04]',
                secondary && 'group-hover:opacity-0',
              )}
            />
            {secondary && (
              <Image
                src={secondary.url}
                alt=""
                fill
                sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw"
                className="object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <span className="text-faint flex h-full items-center justify-center font-serif text-3xl">
            {product.name.charAt(0)}
          </span>
        )}
      </Link>
      <div className="pointer-events-none absolute top-3 left-3 flex flex-col items-start gap-1.5">
        {!product.inStock && <span className={badge('bg-ink/85 text-paper')}>{t('soldOut')}</span>}
        {product.inStock && product.isBestSeller && (
          <span className={badge('bg-gold text-ink shadow-[0_4px_10px_-4px_rgb(90_14_28/0.4)]')}>
            {t('bestSeller')}</span>
        )}
        {product.inStock && saving > 0 && (
          <span className={badge('bg-herb text-paper')}>{t('off', { saving })}</span>
        )}
      </div>
      <WishlistButton
        productId={product.id}
        label={product.name}
        className="absolute top-3 right-3 size-8"
      />
    </div>
  );
}
