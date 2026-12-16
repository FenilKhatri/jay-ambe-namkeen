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
          ['/about', 'Our story'],
        ].map(([href, label]) => (
          <Link key={href} href={href} className="border-b border-line py-3.5 text-[1.6rem] font-semibold tracking-[-0.02em] [font-stretch:86%]">
            {L(label)}
          </Link>
        ))}
        <p className="eyebrow mb-1 mt-6">{t('categories')}</p>
        {categories.map((c) => (
          <Link key={c.slug} href={`/categories/${c.slug}`} className="border-b border-line py-3 text-[1.15rem] text-ink-soft">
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
          <Link href="/contact" className="rounded-md border border-line px-3 py-3">
            {t('contact')}</Link>
        </div>
      </nav>
    </Dialog>
  );
}
