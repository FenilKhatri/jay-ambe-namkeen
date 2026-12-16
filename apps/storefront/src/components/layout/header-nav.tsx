'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import type { NavCategory } from './header';
import { dropLink, NavDropdown } from './nav-dropdown';

/** Shop and the categories it holds, then the two pages people look for before buying. */
export function HeaderNav({
  categories,
  overlay = false,
}: {
  categories: NavCategory[];
  overlay?: boolean;
}) {
  const t = useTranslations('components.layout.headerNav');
  const L = useLabel();
  const pathname = usePathname();
  const navLink = (href: string, label: string) => {
    const active = pathname.startsWith(href);
    return (
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'relative py-2 transition-colors',
          overlay ? 'hover:text-paper' : 'hover:text-herb-deep',
          active && (overlay ? 'text-paper' : 'text-herb-deep'),
          active &&
            'after:bg-gold after:absolute after:inset-x-0 after:-bottom-[3px] after:h-[3px] after:rounded-full',
        )}
      >
        {L(label)}
      </Link>
    );
  };

  return (
    <nav
      aria-label={t('primary')}
      className={cn(
        'ml-6 hidden items-center gap-8 text-[15.5px] font-medium lg:flex xl:ml-10',
        overlay ? 'text-paper/85' : 'text-ink-soft',
      )}
    >
      {navLink('/products', 'Shop all')}
      <NavDropdown
        label={t('categories')}
        active={pathname.startsWith('/categories')}
        overlay={overlay}
      >
        {categories.map((c) => (
          <Link key={c.slug} href={`/categories/${c.slug}`} className={dropLink}>
            {c.name}
          </Link>
        ))}
        <Link
          href="/categories"
          className={cn(dropLink, 'text-herb border-line mt-1 border-t pt-3 font-semibold')}
        >
          {t('allCategories')}
        </Link>
      </NavDropdown>
      {navLink('/about', 'Our story')}
      {navLink('/contact', 'Contact')}
    </nav>
  );
}
