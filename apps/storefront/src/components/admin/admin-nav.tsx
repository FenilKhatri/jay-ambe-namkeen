'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { ClipboardList, FileText, Gift, History, Image as ImageIcon, LayoutDashboard, LifeBuoy, Mail, MapPin, Megaphone, Package, Settings, ShieldCheck, Star, Store, Tags, Undo2, Users, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { Permission } from '@jan/shared';
import { Logo } from '@/components/layout/logo';
import { cn } from '@/lib/cn';

interface NavItem {
  href: string;
  label: string;
  Icon: LucideIcon;
  perm: Permission;
}

const NAV: { group: string; items: NavItem[] }[] = [
  { group: 'Overview', items: [{ href: '/admin', label: 'Dashboard', Icon: LayoutDashboard, perm: 'dashboard.view' }] },
  {
    group: 'Sales',
    items: [
      { href: '/admin/orders', label: 'Orders', Icon: ClipboardList, perm: 'orders.read' },
      { href: '/admin/returns', label: 'Returns', Icon: Undo2, perm: 'orders.read' },
      { href: '/admin/customers', label: 'Customers', Icon: Users, perm: 'customers.read' },
      { href: '/admin/coupons', label: 'Coupons', Icon: Gift, perm: 'coupons.manage' },
    ],
  },
  {
    group: 'Catalogue',
    items: [
      { href: '/admin/products', label: 'Products', Icon: Package, perm: 'catalog.read' },
      { href: '/admin/categories', label: 'Categories', Icon: Tags, perm: 'catalog.read' },
    ],
  },
  {
    group: 'Storefront',
    items: [
      { href: '/admin/banners', label: 'Banners', Icon: ImageIcon, perm: 'content.manage' },
      { href: '/admin/homepage', label: 'Homepage', Icon: FileText, perm: 'content.manage' },
      { href: '/admin/delivery', label: 'Delivery areas', Icon: MapPin, perm: 'delivery.manage' },
      { href: '/admin/settings', label: 'Store settings', Icon: Settings, perm: 'settings.manage' },
    ],
  },
  {
    group: 'Engagement',
    items: [
      { href: '/admin/support', label: 'Support', Icon: LifeBuoy, perm: 'support.read' },
      { href: '/admin/reviews', label: 'Reviews & feedback', Icon: Star, perm: 'reviews.moderate' },
      { href: '/admin/messages', label: 'Contact messages', Icon: Mail, perm: 'support.read' },
      { href: '/admin/campaigns', label: 'Broadcasts', Icon: Megaphone, perm: 'notifications.broadcast' },
    ],
  },
  {
    group: 'Team',
    items: [
      { href: '/admin/team', label: 'Admins & roles', Icon: ShieldCheck, perm: 'admins.manage' },
      { href: '/admin/audit', label: 'Audit log', Icon: History, perm: 'audit.read' },
    ],
  },
];

const isActive = (href: string, pathname: string) => (href === '/admin' ? pathname === href : pathname.startsWith(href));

/** Name of the section the admin is in, for the top bar. */
export function sectionLabel(pathname: string): string {
  return NAV.flatMap((g) => g.items).find((i) => isActive(i.href, pathname))?.label ?? 'Admin';
}

export function AdminSidebar({ permissions, pathname }: { permissions: Permission[]; pathname: string }) {
  const t = useTranslations('components.admin.adminNav');
  const L = useLabel();
  const nav = NAV.map((g) => ({ ...g, items: g.items.filter((i) => permissions.includes(i.perm)) })).filter((g) => g.items.length);

  return (
    <nav aria-label={t('admin')} className="flex h-full flex-col overflow-y-auto">
      <div className="border-b border-gold/15 px-6 pt-7 pb-6">
        <Logo tone="paper" />
      </div>
      <div className="flex flex-col gap-6 px-3 py-6">
        {nav.map((g) => (
          <div key={g.group}>
            <p className="mb-1 px-3 text-[12px] font-medium text-gold/55">{L(g.group)}</p>
            <ul className="flex flex-col">
              {g.items.map(({ href, label, Icon }) => {
                const active = isActive(href, pathname);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'relative flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-gold',
                        active ? 'bg-paper/[0.07] font-medium text-gold before:absolute before:inset-y-1.5 before:-left-3 before:w-[3px] before:rounded-r-full before:bg-gold' : 'text-paper/75 hover:bg-paper/[0.05] hover:text-paper',
                      )}
                    >
                      <Icon className="size-[17px] shrink-0" strokeWidth={1.6} /> {L(label)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <Link href="/" target="_blank" className="mx-3 mt-auto mb-5 flex items-center gap-3 rounded-lg border border-gold/20 px-3 py-2.5 text-[13.5px] text-paper/75 transition-colors hover:border-gold/50 hover:text-gold focus-visible:outline-2 focus-visible:outline-gold">
        <Store className="size-[17px]" strokeWidth={1.6} />  {t('viewStorefront')}</Link>
    </nav>
  );
}
