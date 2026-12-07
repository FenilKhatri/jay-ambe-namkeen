import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AccountNav } from '@/components/account/account-nav';
import { CustomerOnly } from '@/components/checkout/sign-in-prompt';

// Private, session-gated area: children render only after the client auth check, so instant-navigation validation can't see them.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: { default: t('yourAccount'), template: `%s · ${t('yourAccount')}` }, robots: { index: false } };
}

export default function AccountLayout({ children }: LayoutProps<'/account'>) {
  return (
    <div className="container-page pb-24 pt-10 md:pt-14">
      <Suspense>
        <CustomerOnly>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <AccountNav />
          </aside>
          <div>{children}</div>
        </div>
        </CustomerOnly>
      </Suspense>
    </div>
  );
}
