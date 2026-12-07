'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { Dialog } from '@/components/ui/dialog';
import { useRealtime } from '@/providers/realtime-provider';
import { useSession } from '@/providers/session-provider';
import { useShop } from '@/providers/shop-provider';
import type { NavCategory } from './header';

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  storeName: string;
  categories: NavCategory[];
  accountHref: string;
}

export function MobileMenu({ open, onClose, storeName, categories, accountHref }: MobileMenuProps) {
  const t = useTranslations('components.layout.mobileMenu');
  const L = useLabel();
  const { user } = useSession();
  const { wishlist } = useShop();
  const { counts } = useRealtime();

  return (
    <Dialog open={open} onClose={onClose} title={storeName} side="left">
      <nav aria-label={t('mobile')} className="flex flex-col" onClick={(e) => (e.target as HTMLElement).closest('a') && onClose()}>
        {[
          ['/', 'Home'],
          ['/products', 'Shop all'],
        ].map(([href, label]) => (
          <Link key={href} href={href} className="border-b border-line py-3.5 font-serif text-2xl">
            {L(label)}
          </Link>
        ))}
        <p className="eyebrow mb-1 mt-6">{t('categories')}</p>
        {categories.map((c) => (
          <Link key={c.slug} href={`/categories/${c.slug}`} className="border-b border-line py-3 font-serif text-xl text-ink-soft">
            {c.name}
          </Link>
        ))}
        <div className="mt-6 grid grid-cols-2 gap-2 text-sm">
          <Link href={accountHref} className="rounded-md border border-line px-3 py-3">
            {user ? t('account') : t('signIn')}
          </Link>
          <Link href="/wishlist" className="rounded-md border border-line px-3 py-3">
            {t('wishlist', { value: wishlist.size > 0 ? `(${wishlist.size})` : '' })}</Link>
          {user?.kind === 'customer' && (
            <>
              <Link href="/account/orders" className="rounded-md border border-line px-3 py-3">
                {t('orders')}</Link>
              <Link href="/account/notifications" className="rounded-md border border-line px-3 py-3">
                {t('notifications', { value: counts.unread > 0 ? `(${counts.unread})` : '' })}</Link>
            </>
          )}
          <Link href="/about" className="rounded-md border border-line px-3 py-3">
            {t('about')}</Link>
          <Link href="/contact" className="rounded-md border border-line px-3 py-3">
            {t('contact')}</Link>
        </div>
      </nav>
    </Dialog>
  );
}
