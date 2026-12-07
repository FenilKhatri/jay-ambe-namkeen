'use client';

import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import { ArrowUpRight, MailWarning } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { OrderSummaryDTO, PagedResult } from '@jan/shared';
import { OrderStatusBadge } from '@/components/account/status';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { money } from '@/lib/format';
import { useSession } from '@/providers/session-provider';
import { PasswordCard } from './_components/password-card';
import { ProfileCard } from './_components/profile-card';

export default function AccountOverviewPage() {
  const F = useFormat();
  const t = useTranslations('app.store.account.page');
  const { user } = useSession();
  const { toast } = useToast();
  const [orders, setOrders] = useState<OrderSummaryDTO[] | null>(null);
  useEffect(() => {
    api<PagedResult<OrderSummaryDTO>>('/account/orders?limit=3').then((r) => setOrders(r.items)).catch(() => setOrders([]));
  }, []);

  return (
    <div className="flex flex-col gap-8">
      <title>{t('yourAccountJayAmbeNamkeen')}</title>
      <header>
        <p className="eyebrow mb-2">{t('yourAccount')}</p>
        <h1 className="text-4xl md:text-5xl">
          {t('namaste')} <em className="text-gold-deep">{user?.name.split(' ')[0]}</em>
        </h1>
      </header>

      {user && !user.emailVerified && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-saffron/40 bg-saffron-soft/60 px-5 py-4 text-[14px]">
          <p className="flex items-center gap-2">
            <MailWarning className="size-4 text-[#8a5a12]" />  {t('pleaseConfirmYourEmailAddress')}{user.email}).
          </p>
          <Button size="sm" variant="outline" onClick={() => void api('/auth/resend-verification', { method: 'POST' }).then(() => toast({ tone: 'success', title: t('verificationEmailSent') })).catch((e: unknown) => toast({ tone: 'error', title: t('couldNotSend'), description: errorMessage(e) }))}>
            {t('resendLink')}</Button>
        </div>
      )}

      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-2xl">{t('recentOrders')}</h2>
          <Link href="/account/orders" className="inline-flex items-center gap-1 text-[13px] underline underline-offset-4">
            {t('allOrders')} <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
        {!orders ? (
          <Skeleton className="h-28 w-full" />
        ) : orders.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line-strong/70 p-6 text-[15px] text-muted">
            {t.rich('noOrdersYetStartWith', { link0: (c) => <Link href="/products" className="text-ink underline">{c}</Link> })}</p>
        ) : (
          <ul className="divide-y divide-line rounded-2xl border border-line bg-paper">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/account/orders/${o.id}`} className="flex items-center gap-4 p-4 hover:bg-cream/50">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-cream">{o.firstItemImage && <Image src={o.firstItemImage.url} alt="" fill sizes="56px" className="object-cover" />}</div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium">{o.firstItemName}</p>
                    <p className="text-[13px] text-muted">
                      {o.orderNumber} · {F.date(o.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <OrderStatusBadge status={o.status} />
                    <span className="text-[14px] tabular-nums">{money(o.total)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ProfileCard />
      <PasswordCard />
    </div>
  );
}
