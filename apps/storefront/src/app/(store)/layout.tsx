import { Suspense } from 'react';
import { HeaderFallback, SiteHeader, WhatsAppButton } from '@/components/layout/site-chrome';
import { SiteFooter } from '@/components/layout/site-footer';

export default function StoreLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="theme-store flex min-h-dvh flex-col">
      <Suspense fallback={<HeaderFallback />}>
        <SiteHeader />
      </Suspense>
      <main id="main" className="flex-1">
        {children}
      </main>
      <Suspense fallback={null}>
        <SiteFooter />
        <WhatsAppButton />
      </Suspense>
    </div>
  );
}
