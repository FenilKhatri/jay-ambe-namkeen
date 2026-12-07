import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import type { DashboardDTO } from '@jan/shared';
import { money } from '@/lib/format';

export function RevenueChart({ series }: { series: DashboardDTO['revenueSeries'] }) {
  const F = useFormat();
  const t = useTranslations('app.admin.panel.components.revenueChart');
  const max = Math.max(1, ...series.map((s) => s.booked));
  return (
    <figure>
      <div className="flex h-44 items-end gap-1.5 sm:gap-2" role="img" aria-label={t('ordersBookedPerDayFor')}>
        {series.map((s) => (
          <div key={s.date} className="group relative flex h-full flex-1 flex-col justify-end" title={t('bookedCollectedOrders', { date: F.date(s.date), money: money(s.booked), money2: money(s.collected), orders: s.orders })}>
            <div className="relative w-full overflow-hidden rounded-t-md bg-gold/45" style={{ height: `${Math.max(3, (s.booked / max) * 100)}%` }}>
              <div className="absolute inset-x-0 bottom-0 bg-herb" style={{ height: s.booked ? `${(s.collected / s.booked) * 100}%` : 0 }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11.5px] text-muted">
        <span>{F.date(series[0]?.date ?? new Date().toISOString())}</span>
        <span>{F.date(series.at(-1)?.date ?? new Date().toISOString())}</span>
      </div>
      <figcaption className="mt-3 flex gap-4 text-[12.5px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-gold/45" />  {t('booked')}</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-herb" />  {t('collected')}</span>
      </figcaption>
    </figure>
  );
}
