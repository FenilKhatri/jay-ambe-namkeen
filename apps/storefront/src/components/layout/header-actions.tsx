'use client';

import { useTranslations } from 'next-intl';
import { Bell, Heart, Search, ShoppingCart, User } from 'lucide-react';
import Link from 'next/link';
import { LanguageSwitcher } from './language-switcher';
import { useRealtime } from '@/providers/realtime-provider';
import { useSession } from '@/providers/session-provider';
import { useShop } from '@/providers/shop-provider';

function CountBadge({ count, label }: { count: number; label: string }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-0.5 -top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-herb px-1 text-[10px] font-bold tabular-nums text-paper ring-2 ring-ivory">
      {count > 99 ? '99+' : count}
      <span className="sr-only"> {label}</span>
    </span>
  );
}

export function HeaderActions({ accountHref, onSearch }: { accountHref: string; onSearch: () => void }) {
  const t = useTranslations('components.layout.headerActions');
  const { user } = useSession();
  const { cart, wishlist } = useShop();
  const { counts } = useRealtime();
  // Distinct products (pack sizes), not total units: 7 packs of one item count as 1.
  const cartCount = cart?.items.length ?? 0;

  return (
    <div className="flex items-center gap-0.5 md:gap-1.5">
      <button type="button" onClick={onSearch} aria-label={t('searchProducts')} className="inline-flex size-10 items-center justify-center rounded-full hover:bg-cream">
        <Search className="size-[21px]" strokeWidth={1.7} />
      </button>
      <Link href="/wishlist" aria-label={t('wishlist')} className="relative hidden size-10 items-center justify-center rounded-full hover:bg-cream sm:inline-flex lg:hidden">
        <Heart className="size-[19px]" strokeWidth={1.6} />
        <CountBadge count={wishlist.size} label={t('savedItems')} />
      </Link>
      {user && (
        <Link href={user.kind === 'admin' ? '/admin/notifications' : '/account/notifications'} aria-label={t('notifications', { value: counts.unread ? `, ${counts.unread} unread` : '' })} className="relative hidden size-10 items-center justify-center rounded-full hover:bg-cream sm:inline-flex">
          <Bell className="size-[19px]" strokeWidth={1.6} />
          {counts.unread > 0 && <span aria-hidden className="absolute right-2 top-2 size-2 rounded-full bg-herb ring-2 ring-ivory" />}
        </Link>
      )}
      <Link href={accountHref} aria-label={user ? t('yourAccount') : t('signIn')} className="hidden size-10 items-center justify-center rounded-full hover:bg-cream sm:inline-flex">
        <User className="size-[21px]" strokeWidth={1.7} />
      </Link>
      <Link href="/cart" aria-label={t('cart', { value: cartCount ? `, ${cartCount} items` : '' })} className="relative inline-flex size-10 items-center justify-center rounded-full hover:bg-cream">
        <ShoppingCart className="size-[21px]" strokeWidth={1.7} />
        <CountBadge count={cartCount} label={t('itemsInCart')} />
      </Link>
      <LanguageSwitcher />
    </div>
  );
}
