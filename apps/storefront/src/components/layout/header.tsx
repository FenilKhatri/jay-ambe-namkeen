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
  coverageNote: string | null;
  categories: NavCategory[];
  freeDeliveryThreshold: number;
  phone: string | null;
}

/** Sticky header height: keep in step with HEADER_OFFSET users (shop toolbar, scroll margins). */
export const HEADER_HEIGHT = 'h-16 md:h-[72px]';

export function Header({
  storeName,
  logoUrl,
  announcement,
  coverageNote,
  categories,
  freeDeliveryThreshold,
  phone,
}: HeaderProps) {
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

  // "/" opens search from anywhere, as on most large stores.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        e.key !== '/' ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        el?.closest('input, textarea, select, [contenteditable="true"]')
      )
        return;
      e.preventDefault();
      setSearchOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const accountHref = user ? (user.kind === 'admin' ? '/admin' : '/account') : '/login';

  return (
    <>
      <AnnouncementBar
        announcement={announcement}
        coverageNote={coverageNote}
        freeDeliveryThreshold={freeDeliveryThreshold}
        phone={phone}
      />

      <header
        className={cn(
          'bg-paper/95 sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-200',
          scrolled ? 'border-line' : 'border-transparent',
        )}
      >
        <div className={cn('container-page flex items-center gap-4', HEADER_HEIGHT)}>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label={t('openMenu')}
            className="hover:bg-cream -ml-2 inline-flex size-10 items-center justify-center rounded-full lg:hidden"
          >
            <Menu className="size-[22px]" strokeWidth={1.7} />
          </button>
          <Logo name={storeName} logoUrl={logoUrl} tone="brand" size="header" />
          <HeaderNav categories={categories} />
          <HeaderActions accountHref={accountHref} onSearch={() => setSearchOpen(true)} />
        </div>
      </header>

      <MobileMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        storeName={storeName}
        categories={categories}
        accountHref={accountHref}
      />

      <SearchDialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        categories={categories}
      />
    </>
  );
}
