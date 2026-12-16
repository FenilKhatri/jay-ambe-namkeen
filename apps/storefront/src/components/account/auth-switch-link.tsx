'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { safeReturnTo } from '@/lib/pending-action';

/** Link between sign-in and registration that keeps where the shopper was heading (usually checkout). */
export function AuthSwitchLink({
  to,
  children,
  className,
}: {
  to: '/login' | '/register';
  children: ReactNode;
  className?: string;
}) {
  const returnTo = safeReturnTo(useSearchParams().get('returnTo'), '');
  return (
    <Link
      href={returnTo ? `${to}?returnTo=${encodeURIComponent(returnTo)}` : to}
      className={className}
    >
      {children}
    </Link>
  );
}
