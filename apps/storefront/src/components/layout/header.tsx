'use client';

import { useTranslations } from 'next-intl';
import { Menu } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { useSession } from '@/providers/session-provider';
import { AnnouncementBar } from './announcement-bar';
import { HeaderActions } from './header-actions';
import { HeaderNav } from './header-nav';
import { Logo } from './logo';
import { MobileMenu } from './mobile-menu';
import { SearchDialog } from './search-dialog';

export interface NavCategory {
  name: string;
  slug: string;
}

interface HeaderProps {
  storeName: string;
  tagline: string | null;
  logoUrl: string | null;
  announcement: string | null;
  categories: NavCategory[];
  freeDeliveryThreshold: number;
  phone: string | null;
}

export function Header({ storeName, tagline, logoUrl, announcement, categories, freeDeliveryThreshold, phone }: HeaderProps) {
  const t = useTranslations('components.layout.header');
  const { user } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const accountHref = user ? (user.kind === 'admin' ? '/admin' : '/account') : '/login';

  return (
    <>
      <AnnouncementBar announcement={announcement} freeDeliveryThreshold={freeDeliveryThreshold} phone={phone} />

      <header className={cn('sticky top-0 z-40 border-b bg-ivory/95 backdrop-blur-md transition-shadow duration-300', scrolled ? 'border-line shadow-[0_6px_20px_-14px_rgb(78_12_23/0.35)]' : 'border-transparent')}>
        <div className="container-page flex h-[72px] items-center justify-between gap-4 md:h-[88px]">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setMenuOpen(true)} aria-label={t('openMenu')} className="-ml-2 inline-flex size-10 items-center justify-center rounded-full hover:bg-cream lg:hidden">
              <Menu className="size-5" strokeWidth={1.6} />
            </button>
            <Logo name={storeName} logoUrl={logoUrl} tone="brand" size="header" subtitle={tagline} />
          </div>

          <HeaderNav categories={categories} />

          <HeaderActions accountHref={accountHref} onSearch={() => setSearchOpen(true)} />
        </div>
      </header>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} storeName={storeName} categories={categories} accountHref={accountHref} />

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} categories={categories} />
    </>
  );
}
