'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import type { NavCategory } from './header';
import { dropLink, NavDropdown } from './nav-dropdown';

const SHOP_LINKS = [
  { href: '/products', label: 'All products' },
  { href: '/products?sort=popular', label: 'Best sellers' },
  { href: '/products?sort=newest', label: 'New arrivals' },
  { href: '/products?sort=rating', label: 'Top rated' },
];

export function HeaderNav({ categories }: { categories: NavCategory[] }) {
  const t = useTranslations('components.layout.headerNav');
  const L = useLabel();
  const pathname = usePathname();
  const navLink = (href: string, label: string, exact = false) => {
    const active = exact ? pathname === href : pathname.startsWith(href);
    return (
      <Link href={href} aria-current={active ? 'page' : undefined} className={cn('relative py-2 transition-colors hover:text-herb', active && 'font-semibold text-herb after:absolute after:inset-x-0 after:-bottom-2 after:h-[3px] after:rounded-full after:bg-herb')}>
        {L(label)}
      </Link>
    );
  };

  return (
    <nav aria-label={t('primary')} className="hidden items-center gap-10 text-[15px] font-medium text-ink-soft lg:flex">
      {navLink('/', 'Home', true)}
      <NavDropdown label={t('shop')} active={pathname.startsWith('/products')}>
        {SHOP_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={dropLink}>
            {l.label}
          </Link>
        ))}
      </NavDropdown>
      <NavDropdown label={t('categories')} active={pathname.startsWith('/categories')}>
        {categories.map((c) => (
          <Link key={c.slug} href={`/categories/${c.slug}`} className={dropLink}>
            {c.name}
          </Link>
        ))}
      </NavDropdown>
      {navLink('/about', 'About')}
      {navLink('/contact', 'Contact')}
    </nav>
  );
}
