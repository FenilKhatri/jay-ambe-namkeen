import { useTranslations } from 'next-intl';
import { Phone, Star, Truck } from 'lucide-react';
import { formatPaise } from '@jan/shared';

interface AnnouncementBarProps {
  announcement: string | null;
  freeDeliveryThreshold: number;
  phone: string | null;
}

export function AnnouncementBar({ announcement, freeDeliveryThreshold, phone }: AnnouncementBarProps) {
  const t = useTranslations('components.layout.announcementBar');
  return (
    <div className="bg-herb-deep text-[12.5px] text-paper/95">
      <div className="container-page grid h-10 grid-cols-1 items-center md:grid-cols-3">
        <p className="flex items-center justify-center gap-2 md:justify-start">
          <Truck className="size-3.5 text-gold" aria-hidden />
          {announcement ?? (freeDeliveryThreshold > 0 ? t('freeDeliveryOnOrdersAbove', { paise: formatPaise(freeDeliveryThreshold) }) : t('freeDeliveryOnEveryOrder'))}
        </p>
        <p className="hidden items-center justify-center gap-2 md:flex">
          <Star className="size-3.5 fill-gold text-gold" aria-hidden />  {t('authenticGujaratiTaste')} <span aria-hidden className="size-1 rounded-full bg-gold" />
        </p>
        <p className="hidden justify-end md:flex">
          {phone && (
            <a href={`tel:+91${phone}`} className="flex items-center gap-2 hover:text-paper">
              <Phone className="size-3.5 text-gold" aria-hidden />  {t('callWhatsapp91')} {phone.replace(/(\d{5})(\d{5})/, '$1 $2')}
            </a>
          )}
        </p>
      </div>
    </div>
  );
}
