'use client';

import { useTranslations } from 'next-intl';
import { Bell, Heart, Search, ShoppingBag, User } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { LanguageSwitcher } from './language-switcher';
import { useRealtime } from '@/providers/realtime-provider';
import { useSession } from '@/providers/session-provider';
import { useShop } from '@/providers/shop-provider';

export function HeaderActions({
  accountHref,
  onSearch,
  overlay = false,
}: {
  accountHref: string;
  onSearch: () => void;
  overlay?: boolean;
}) {
  const ICON_BUTTON = cn(
    'relative size-10 items-center justify-center rounded-full transition-colors',
    overlay ? 'hover:bg-paper/10' : 'hover:bg-cream',
  );
  const t = useTranslations('components.layout.headerActions');
  const { user } = useSession();
  const { cart, wishlist } = useShop();
  const { counts } = useRealtime();
  // Distinct products (pack sizes), not total units: 7 packs of one item count as 1.
  const cartCount = cart?.items.length ?? 0;

  return (
    <div className="ml-auto flex items-center gap-0.5 md:gap-1">
      {/* A visible field on wide screens: shoppers who know what they want look for a search box. */}
      <button
        type="button"
        onClick={onSearch}
        className={cn(
          'mr-2 hidden h-10 w-56 items-center gap-2.5 rounded-full border px-4 text-[14.5px] transition-colors xl:flex',
          overlay
            ? 'border-paper/25 bg-paper/10 text-paper/80 hover:border-paper/50 backdrop-blur-sm'
            : 'border-line bg-cream text-muted hover:border-line-strong',
        )}
      >
        <Search className="size-[17px]" strokeWidth={1.8} aria-hidden />
        <span className="flex-1 text-left">{t('searchSnacks')}</span>
        <kbd
          aria-hidden
          className="border-line-strong text-faint rounded border px-1.5 font-sans text-[11px] leading-5"
        >
          /
        </kbd>
      </button>
      <button
        type="button"
        onClick={onSearch}
        aria-label={t('searchProducts')}
        className={cn(ICON_BUTTON, 'inline-flex xl:hidden')}
      >
        <Search className="size-[21px]" strokeWidth={1.7} />
      </button>
      <Link
        href="/wishlist"
        aria-label={t('wishlist')}
        className={cn(ICON_BUTTON, 'hidden sm:inline-flex')}
      >
        <Heart className="size-[20px]" strokeWidth={1.7} />
        {wishlist.size > 0 && (
          <span
            aria-hidden
            className="bg-terracotta ring-paper absolute top-2 right-2 size-2 rounded-full ring-2"
          />
        )}
        <span className="sr-only">
          {wishlist.size > 0 ? ` (${wishlist.size} ${t('savedItems')})` : ''}
        </span>
      </Link>
      {user && (
        <Link
          href={user.kind === 'admin' ? '/admin/notifications' : '/account/notifications'}
          aria-label={t('notifications', {
            value: counts.unread ? `, ${counts.unread} unread` : '',
          })}
          className={cn(ICON_BUTTON, 'hidden sm:inline-flex')}
        >
          <Bell className="size-[20px]" strokeWidth={1.7} />
          {counts.unread > 0 && (
            <span
              aria-hidden
              className="bg-herb ring-paper absolute top-2 right-2 size-2 rounded-full ring-2"
            />
          )}
        </Link>
      )}
      <Link
        href={accountHref}
        aria-label={user ? t('yourAccount') : t('signIn')}
        className={cn(ICON_BUTTON, 'hidden sm:inline-flex')}
      >
        <User className="size-[21px]" strokeWidth={1.7} />
      </Link>
      <Link
        href="/cart"
        aria-label={t('cart', { value: cartCount ? `, ${cartCount} items` : '' })}
        className={cn(
          'relative inline-flex h-10 items-center gap-2 rounded-full transition-colors',
          cartCount > 0
            ? cn(
                'pr-3.5 pl-3',
                overlay
                  ? 'bg-gold text-ink hover:brightness-105'
                  : 'bg-herb text-paper hover:bg-herb-deep',
              )
            : cn('w-10 justify-center', overlay ? 'hover:bg-paper/10' : 'hover:bg-cream'),
        )}
      >
        <ShoppingBag className="size-[20px]" strokeWidth={1.8} />
        {cartCount > 0 && (
          <span className="text-[14px] font-semibold tabular-nums" aria-hidden>
            {cartCount > 99 ? '99+' : cartCount}
          </span>
        )}
      </Link>
      <LanguageSwitcher overlay={overlay} />
    </div>
  );
}
