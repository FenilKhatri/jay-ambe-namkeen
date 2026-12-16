'use client';

import { useTranslations } from 'next-intl';
import { Menu } from 'lucide-react';
import { usePathname } from 'next/navigation';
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
  const pathname = usePathname();
  // On the home page the bar and header sit transparently over the full-bleed hero
  // (which is pulled up beneath them) until the shopper scrolls.
  const overHero = pathname === '/';
  const overlay = overHero && !scrolled;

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
        overlay={overHero}
      />

      <header
        className={cn(
          'sticky top-0 z-40 border-b transition-[background-color,border-color,color] duration-300',
          overlay
            ? 'text-paper border-transparent bg-transparent'
            : 'bg-paper/95 text-ink backdrop-blur-md',
          !overlay && (scrolled ? 'border-line' : 'border-transparent'),
        )}
      >
        <div className={cn('container-page flex items-center gap-4', HEADER_HEIGHT)}>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label={t('openMenu')}
            className={cn(
              '-ml-2 inline-flex size-10 items-center justify-center rounded-full lg:hidden',
              overlay ? 'hover:bg-paper/10' : 'hover:bg-cream',
            )}
          >
            <Menu className="size-[22px]" strokeWidth={1.7} />
          </button>
          <Logo
            name={storeName}
            logoUrl={logoUrl}
            tone={overlay ? 'paper-gold' : 'brand'}
            size="header"
          />
          <HeaderNav categories={categories} overlay={overlay} />
          <HeaderActions
            accountHref={accountHref}
            onSearch={() => setSearchOpen(true)}
            overlay={overlay}
          />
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
