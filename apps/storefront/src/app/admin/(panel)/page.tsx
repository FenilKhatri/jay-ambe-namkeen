'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { DashboardDTO } from '@jan/shared';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/account/status';
import { DataTable, ErrorNote, Panel, useAdminQuery, type Column } from '@/components/admin/kit';
import { useSession } from '@/providers/session-provider';
import { EmptyState } from '@/components/ui/misc';
import { Skeleton } from '@/components/ui/spinner';
import { money } from '@/lib/format';
import { BestSellersPanel, LowStockPanel, NewCustomersPanel } from './_components/dashboard-panels';
import { RevenueChart } from './_components/revenue-chart';

function greeting(): 'goodMorning' | 'goodAfternoon' | 'goodEvening' {
  const h = new Date().getHours();
  return h < 12 ? 'goodMorning' : h < 17 ? 'goodAfternoon' : 'goodEvening';
}

export default function AdminDashboardPage() {
  const t = useTranslations('app.admin.panel.page');
  const router = useRouter();
  const { user } = useSession();
  const { data, loading, error } = useAdminQuery<DashboardDTO>('/dashboard');

  const orderCols: Column<DashboardDTO['recentOrders'][number]>[] = [
    { key: 'n', header: t('order'), cell: (o) => <span className="font-medium">{o.orderNumber}</span> },
    { key: 'c', header: t('customer'), cell: (o) => o.customer?.name ?? '—' },
    { key: 's', header: t('status'), cell: (o) => <OrderStatusBadge status={o.status} /> },
    { key: 'p', header: t('payment'), cell: (o) => <PaymentStatusBadge status={o.paymentStatus} /> },
    { key: 'a', header: t('total'), align: 'right', cell: (o) => money(o.total) },
  ];

  return (
    <>
      <ErrorNote message={error} />
      {loading && !data ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : data ? (
        <div className="flex flex-col gap-6">
          <section aria-label={t('storeAtAGlance')} className="relative overflow-hidden rounded-2xl bg-[#3f0a14] px-6 py-7 text-paper md:px-9 md:py-9">
            {/* A faint brass ring echoes the storefront's temple arches without competing with the numbers. */}
            <span aria-hidden className="pointer-events-none absolute -top-40 -right-32 size-[26rem] rounded-full border border-gold/15" />
            <span aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-[18rem] rounded-full border border-gold/10" />
            <div className="relative flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="font-serif text-[1.6rem] leading-tight md:text-[2rem]">
                {t(greeting())}, {user?.name.split(' ')[0]}
              </h1>
              <p className="text-[13.5px] text-paper/60">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            </div>
            <dl className="relative mt-6 grid grid-cols-3 gap-x-4 gap-y-6 md:mt-8 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:gap-0 lg:divide-x lg:divide-gold/20">
              <div className="col-span-3 border-b border-gold/20 pb-6 lg:col-span-1 lg:border-b-0 lg:pr-8 lg:pb-0">
                <dt className="text-[13px] text-paper/65">{t('salesCollected')}</dt>
                <dd className="mt-2 font-serif text-[2.6rem] leading-none text-gold tabular-nums md:text-[3.25rem]">{money(data.totals.salesPaid)}</dd>
                <dd className="mt-2.5 text-[12.5px] text-paper/55">{t('bookedInTotal', { money: money(data.totals.salesBooked) })}</dd>
              </div>
              {[
                { label: t('orders'), value: data.totals.orders, hint: t('activeDelivered', { pendingOrders: data.totals.pendingOrders, deliveredOrders: data.totals.deliveredOrders }), href: '/admin/orders' },
                { label: t('awaitingPayment'), value: data.totals.pendingPayments, hint: t('toCollect', { money: money(data.totals.pendingPaymentAmount) }), href: '/admin/orders' },
                { label: t('customers'), value: data.totals.customers, hint: t('signedUpSoFar'), href: '/admin/customers' },
              ].map((s) => (
                <div key={s.label} className="lg:px-8 lg:last:pr-0">
                  {/* Two-line slot on phones keeps the figures level when a label wraps. */}
                  <dt className="min-h-[2lh] text-[13px] leading-tight text-paper/65 sm:min-h-0">{s.label}</dt>
                  <dd className="mt-2 font-serif text-[1.6rem] leading-none tabular-nums md:text-[2rem]">
                    <Link href={s.href} className="rounded-sm hover:text-gold focus-visible:outline-2 focus-visible:outline-gold">
                      {s.value}
                    </Link>
                  </dd>
                  <dd className="mt-2.5 text-[12.5px] text-paper/55">{s.hint}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <Panel title={t('last14Days')}>
              <RevenueChart series={data.revenueSeries} />
            </Panel>
            <BestSellersPanel products={data.popularProducts} />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <Panel title={t('recentOrders')} flush action={<Link href="/admin/orders" className="text-[13px] text-herb underline underline-offset-4">{t('viewAll')}</Link>}>
              <DataTable columns={orderCols} rows={data.recentOrders} rowKey={(o) => o.id} onRowClick={(o) => router.push(`/admin/orders/${o.id}`)} empty={<EmptyState title={t('noOrdersYet')} />} />
            </Panel>
            <div className="flex flex-col gap-6">
              <LowStockPanel lowStock={data.lowStock} />
              <NewCustomersPanel customers={data.recentCustomers} />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
