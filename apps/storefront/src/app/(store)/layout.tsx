import { Suspense } from 'react';
import { preload } from 'react-dom';
import { HeaderFallback, SiteHeader, WhatsAppButton } from '@/components/layout/site-chrome';
import { SiteFooter } from '@/components/layout/site-footer';

export default function StoreLayout({ children }: LayoutProps<'/'>) {
  // Anek's Latin file is on every store page (it also carries the rupee sign): fetch it early.
  preload('/fonts/anek-latin.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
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
