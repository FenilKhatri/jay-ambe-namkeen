'use client';

import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/ui/toast';
import { RealtimeProvider } from './realtime-provider';
import { SessionProvider } from './session-provider';
import { ShopProvider } from './shop-provider';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <SessionProvider>
        <RealtimeProvider>
          <ShopProvider>{children}</ShopProvider>
        </RealtimeProvider>
      </SessionProvider>
    </ToastProvider>
  );
}
