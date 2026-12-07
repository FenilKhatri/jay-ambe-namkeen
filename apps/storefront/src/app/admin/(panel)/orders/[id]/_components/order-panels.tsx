import { useTranslations } from 'next-intl';
import Image from 'next/image';
import type { OrderDTO } from '@jan/shared';
import { Panel } from '@/components/admin/kit';
import { PricingSummary } from '@/components/checkout/order-summary';
import { money } from '@/lib/format';

export function OrderItemsPanel({ order }: { order: OrderDTO }) {
  const t = useTranslations('app.admin.panel.orders.id.components.orderPanels');
  return (
    <Panel title={t('items')} flush>
      <ul className="divide-y divide-line">
        {order.items.map((i) => (
          <li key={i.id} className="flex items-center gap-4 px-5 py-4">
            <span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-cream">{i.image && <Image src={i.image.url} alt="" fill sizes="56px" className="object-cover" />}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{i.name}</span>
              <span className="text-[13px] text-muted">
                {i.packLabel} · {i.sku} · {money(i.unitPrice)} × {i.quantity}
              </span>
            </span>
            <span className="tabular-nums">{money(i.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <div className="border-t border-line p-5">
        <PricingSummary pricing={order.pricing} couponCode={order.coupon?.code} />
      </div>
    </Panel>
  );
}

export function CustomerPanel({ order }: { order: OrderDTO }) {
  const t = useTranslations('app.admin.panel.orders.id.components.orderPanels');
  return (
    <Panel title={t('customerDelivery')}>
      <div className="flex flex-col gap-1 text-[14px]">
        <p className="font-medium">{order.address.fullName}</p>
        <p className="text-ink-soft">
          {order.address.line1}
          {order.address.line2 ? `, ${order.address.line2}` : ''}, {order.address.area}, {order.address.city} {order.address.pincode}
        </p>
        <a href={`tel:+91${order.address.phone}`} className="text-herb underline underline-offset-4">
          +91 {order.address.phone}
        </a>
        {order.customer?.email && <p className="text-muted">{order.customer.email}</p>}
        {order.address.location && (
          <a href={`https://www.google.com/maps?q=${order.address.location.lat},${order.address.location.lng}`} target="_blank" rel="noopener noreferrer" className="mt-1 text-herb underline underline-offset-4">
            {t('openMapPin')}</a>
        )}
        {order.instructions && <p className="mt-3 rounded-xl bg-cream px-3 py-2.5 text-ink-soft">“{order.instructions}”</p>}
      </div>
    </Panel>
  );
}
