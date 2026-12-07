'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { Bell, Heart, LifeBuoy, LogOut, MapPin, Package, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/cn';
import { useRealtime } from '@/providers/realtime-provider';
import { useSession } from '@/providers/session-provider';

const LINKS = [
  { href: '/account', label: 'Overview', Icon: User, exact: true },
  { href: '/account/orders', label: 'Orders', Icon: Package },
  { href: '/account/addresses', label: 'Addresses', Icon: MapPin },
  { href: '/account/notifications', label: 'Notifications', Icon: Bell },
  { href: '/account/support', label: 'Support', Icon: LifeBuoy },
  { href: '/wishlist', label: 'Wishlist', Icon: Heart },
];

export function AccountNav() {
  const t = useTranslations('components.account.accountNav');
  const L = useLabel();
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useSession();
  const { counts } = useRealtime();

  return (
    <nav aria-label={t('account')} className="flex flex-col gap-6">
      {user && (
        <div className="hidden lg:block">
          <p className="eyebrow">{t('signedInAs')}</p>
          <p className="mt-1 truncate font-serif text-2xl">{user.name}</p>
          <p className="truncate text-[13px] text-muted">{user.email}</p>
        </div>
      )}
      <ul className="-mx-5 flex gap-1 overflow-x-auto px-5 no-scrollbar lg:mx-0 lg:flex-col lg:px-0">
        {LINKS.map(({ href, label, Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn('flex items-center gap-3 whitespace-nowrap rounded-full px-4 py-2.5 text-[14px] transition-colors', active ? 'bg-herb text-paper' : 'text-ink-soft hover:bg-cream hover:text-ink')}
              >
                <Icon className="size-4" strokeWidth={1.7} />
                {L(label)}
                {href === '/account/notifications' && counts.unread > 0 && (
                  <span className={cn('ml-auto rounded-full px-1.5 text-[11px] font-semibold tabular-nums', active ? 'bg-paper text-ink' : 'bg-terracotta text-paper')}>{counts.unread}</span>
                )}
              </Link>
            </li>
          );
        })}
        <li className="lg:mt-4 lg:border-t lg:border-line lg:pt-4">
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.replace('/');
              router.refresh();
            }}
            className="flex w-full items-center gap-3 whitespace-nowrap rounded-full px-4 py-2.5 text-[14px] text-ink-soft hover:bg-cream hover:text-danger"
          >
            <LogOut className="size-4" strokeWidth={1.7} />  {t('signOut')}</button>
        </li>
      </ul>
    </nav>
  );
}
