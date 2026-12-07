import { useTranslations } from 'next-intl';
import { ExternalLink } from 'lucide-react';
import type { OrderDTO } from '@jan/shared';
import { Card } from './card';

export function OrderAddress({ address }: { address: OrderDTO['address'] }) {
  const t = useTranslations('app.store.account.orders.orderId.components.orderAddress');
  const mapsUrl = address.location ? `https://www.google.com/maps/search/?api=1&query=${address.location.lat},${address.location.lng}` : null;
  return (
    <Card title={t('deliveryAddress')}>
      <address className="text-[14px] not-italic leading-relaxed text-ink-soft">
        <span className="font-medium text-ink">{address.fullName}</span>
        <br />
        {address.line1}
        {address.line2 && `, ${address.line2}`}
        <br />
        {address.area}, {address.city} {address.pincode}
        {address.landmark && (
          <>
            {t.rich('near', { br0: () => <br />, landmark: address.landmark })}</>
        )}
        <br />
        +91 {address.phone}
      </address>
      {mapsUrl && (
        <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-[13px] underline underline-offset-4">
          {t('viewPinOnGoogleMaps')} <ExternalLink className="size-3.5" />
        </a>
      )}
    </Card>
  );
}
