'use client';

import { useTranslations } from 'next-intl';
import { Heart } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useShop } from '@/providers/shop-provider';

export function WishlistButton({ productId, label, className, variant = 'floating' }: { productId: string; label: string; className?: string; variant?: 'floating' | 'outline' }) {
  const t = useTranslations('components.product.wishlistButton');
  const { wishlist, toggleWishlist, busy } = useShop();
  const active = wishlist.has(productId);
  return (
    <button
      type="button"
      onClick={() => void toggleWishlist(productId, label)}
      disabled={busy.has(`w:${productId}`)}
      aria-pressed={active}
      aria-label={active ? t('removeFromWishlist', { label }) : t('saveToWishlist', { label })}
      className={cn(
        'inline-flex items-center justify-center transition-colors disabled:opacity-60',
        variant === 'floating' ? "size-9 rounded-full bg-paper/90 text-ink after:absolute after:-inset-2 after:content-[''] shadow-[0_1px_2px_rgb(0_0_0/0.06)] backdrop-blur hover:bg-paper" : 'size-12 rounded-sm border border-line-strong hover:border-ink',
        className,
      )}
    >
      <Heart className={cn('size-[17px] transition-transform', active && 'scale-110 fill-terracotta text-terracotta')} strokeWidth={1.7} />
    </button>
  );
}
