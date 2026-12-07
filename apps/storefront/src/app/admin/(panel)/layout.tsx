import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AdminShell } from '@/components/admin/admin-shell';

// Private, session-gated area: children render only after the client auth check, so instant-navigation validation can't see them.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: { default: t('admin'), template: `%s · ${t('admin')}` }, robots: { index: false, follow: false } };
}

export default function AdminLayout({ children }: LayoutProps<'/admin'>) {
  // `contents` keeps AdminShell's own layout; the wrapper only supplies the maroon/gold tokens.
  return (
    <div className="theme-store contents">
      {/* AdminShell reads usePathname(); on [id] routes that is unknown at build time, so it needs a Suspense boundary above it. */}
      <Suspense>
        <AdminShell>{children}</AdminShell>
      </Suspense>
    </div>
  );
}
