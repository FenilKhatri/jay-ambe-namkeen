'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { LogOut, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { Spinner } from '@/components/ui/spinner';
import { useSession } from '@/providers/session-provider';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { AdminSidebar, sectionLabel } from './admin-nav';

export function AdminShell({ children }: { children: ReactNode }) {
  const t = useTranslations('components.admin.adminShell');
  const L = useLabel();
  const { user, status, logout } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (status === 'anonymous') router.replace(`/admin/login?returnTo=${encodeURIComponent(pathname)}`);
  }, [status, router, pathname]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);

  if (status === 'loading' || status === 'anonymous') {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner className="size-8 text-herb" />
      </div>
    );
  }
  if (!user || user.kind !== 'admin') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-4xl">{t('staffOnly')}</h1>
        <p className="max-w-sm text-muted">{t('thisAreaIsForThe')}</p>
        <Link href="/admin/login" className="text-herb underline underline-offset-4">
          {t('goToAdminSignIn')}</Link>
      </div>
    );
  }

  const sidebar = <AdminSidebar permissions={user.permissions} pathname={pathname} />;

  return (
    <div className="min-h-dvh bg-ivory lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="hidden bg-[#3f0a14] lg:sticky lg:top-0 lg:block lg:h-dvh">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label={t('closeMenu')} className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-[280px] bg-[#3f0a14]">{sidebar}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-paper/85 px-4 backdrop-blur-md md:px-8">
          <button type="button" onClick={() => setOpen((o) => !o)} aria-label={open ? t('closeMenu') : t('openMenu')} className="inline-flex size-10 items-center justify-center rounded-lg border border-line-strong/70 text-herb lg:hidden">
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
          <p className="truncate font-serif text-[1.15rem] text-herb-deep">{L(sectionLabel(pathname))}</p>
          <div className="ml-auto flex items-center gap-2">
            <LanguageSwitcher />
            <div className="flex items-center gap-2.5 rounded-full border border-line bg-paper py-1 pr-1 pl-1 sm:pr-4">
              <span className="flex size-8 items-center justify-center rounded-full bg-herb font-serif text-[15px] text-gold">{user.name.charAt(0).toUpperCase()}</span>
              <span className="hidden leading-tight sm:block">
                <span className="block text-[13.5px] font-medium">{user.name}</span>
                <span className="block text-[11.5px] text-muted">{user.roleName}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.replace('/admin/login');
              }}
              aria-label={t('signOut')}
              className="inline-flex size-10 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-herb-soft hover:text-herb"
            >
              <LogOut className="size-[17px]" />
            </button>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-8 md:px-8 md:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
