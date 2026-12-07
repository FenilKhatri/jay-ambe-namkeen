import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import { AlertTriangle } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { DashboardDTO } from '@jan/shared';
import { Panel } from '@/components/admin/kit';
import { EmptyState } from '@/components/ui/misc';
import { money } from '@/lib/format';

export function BestSellersPanel({ products }: { products: DashboardDTO['popularProducts'] }) {
  const t = useTranslations('app.admin.panel.components.dashboardPanels');
  return (
    <Panel title={t('bestSellers')} action={<Link href="/admin/products" className="text-[13px] text-herb underline underline-offset-4">{t('allProducts')}</Link>}>
      {products.length === 0 ? (
        <EmptyState title={t('noSalesYet')} description={t('bestSellersAppearAfterThe')} />
      ) : (
        <ul className="flex flex-col gap-3">
          {products.map((p) => (
            <li key={p.id} className="flex items-center gap-3">
              <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-cream">{p.image && <Image src={p.image.url} alt="" fill sizes="44px" className="object-cover" />}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium">{p.name}</span>
                <span className="text-[12.5px] text-muted">{t('sold', { unitsSold: p.unitsSold })}</span>
              </span>
              <span className="text-[14px] tabular-nums">{money(p.revenue)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function LowStockPanel({ lowStock }: { lowStock: DashboardDTO['lowStock'] }) {
  const t = useTranslations('app.admin.panel.components.dashboardPanels');
  return (
    <Panel title={t('lowStock')} action={<AlertTriangle className="size-4 text-terracotta" />}>
      {lowStock.length === 0 ? (
        <p className="text-[14px] text-muted">{t('everyPackIsAboveIts')}</p>
      ) : (
        <ul className="flex flex-col gap-2.5 text-[14px]">
          {lowStock.map((l) => (
            <li key={l.sku} className="flex items-center justify-between gap-3">
              <span className="min-w-0 truncate">
                {l.productName} <span className="text-muted">· {l.packLabel}</span>
              </span>
              <span className={l.stock === 0 ? 'font-medium text-danger' : 'font-medium text-terracotta'}>{t('left', { stock: l.stock })}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function NewCustomersPanel({ customers }: { customers: DashboardDTO['recentCustomers'] }) {
  const F = useFormat();
  const t = useTranslations('app.admin.panel.components.dashboardPanels');
  return (
    <Panel title={t('newCustomers')}>
      {customers.length === 0 ? (
        <p className="text-[14px] text-muted">{t('noCustomersYet')}</p>
      ) : (
        <ul className="flex flex-col gap-2.5 text-[14px]">
          {customers.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3">
              <span className="min-w-0">
                <span className="block truncate font-medium">{c.name}</span>
                <span className="block truncate text-[12.5px] text-muted">{c.email}</span>
              </span>
              <span className="shrink-0 text-[12.5px] text-muted">{F.dateTime(c.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
