'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { Lock } from 'lucide-react';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/misc';
import { Skeleton } from '@/components/ui/spinner';
import { loginUrl } from '@/lib/pending-action';
import { useSession } from '@/providers/session-provider';

/**
 * Client-side gate for customer pages. It only improves UX — every request behind it is
 * independently authenticated and authorised by the API.
 */
export function CustomerOnly({
  children,
  returnTo,
  title = 'Sign in to continue',
  description,
  allowGuests = false,
}: {
  children: ReactNode;
  returnTo?: string;
  title?: string;
  description?: string;
  /** The cart works without an account; only staff accounts are turned away. */
  allowGuests?: boolean;
}) {
  const L = useLabel();
  const t = useTranslations('components.checkout.signInPrompt');
  const { user, status } = useSession();
  const pathname = usePathname();
  const target = returnTo ?? pathname;
  if (status === 'loading') {
    return (
      <div className="flex flex-col gap-4" aria-busy>
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (!user && allowGuests) return <>{children}</>;
  if (!user) {
    return (
      <EmptyState
        icon={<Lock className="size-8" strokeWidth={1.3} />}
        title={L(title)}
        description={description ?? t('yourCartOrdersAndWishlist')}
        action={
          <div className="flex gap-3">
            <ButtonLink href={loginUrl(target)}>{t('signIn')}</ButtonLink>
            <ButtonLink href={`/register?returnTo=${encodeURIComponent(target)}`} variant="outline">
              {t('createAccount')}</ButtonLink>
          </div>
        }
      />
    );
  }
  if (user.kind !== 'customer') {
    return <EmptyState title={t('staffAccount')} description={t('youReSignedInWith')} action={<ButtonLink href="/admin">{t('goToDashboard')}</ButtonLink>} />;
  }
  return <>{children}</>;
}
