import { useTranslations } from 'next-intl';
import { MapPin, Phone } from 'lucide-react';
import { formatPaise } from '@jan/shared';

interface AnnouncementBarProps {
  announcement: string | null;
  /** Settings → delivery → coverage note, e.g. "Currently delivering in and around Himmatnagar". */
  coverageNote: string | null;
  freeDeliveryThreshold: number;
  phone: string | null;
}

/**
 * One line that answers the first question a new visitor has: do you deliver to me?
 * An announcement set in admin takes its place when there is one.
 */
export function AnnouncementBar({
  announcement,
  coverageNote,
  freeDeliveryThreshold,
  phone,
}: AnnouncementBarProps) {
  const t = useTranslations('components.layout.announcementBar');
  const lead = announcement ?? coverageNote;
  const free =
    freeDeliveryThreshold > 0
      ? t('freeDeliveryOver', { paise: formatPaise(freeDeliveryThreshold) })
      : t('freeDeliveryOnEveryOrder');
  return (
    <div className="bg-herb-deep text-paper text-[13px] leading-tight">
      <div className="container-page flex min-h-9 items-center justify-center gap-6 py-2 md:justify-between">
        <p className="flex items-center gap-2 text-center md:text-left">
          <MapPin className="text-gold hidden size-3.5 shrink-0 sm:block" aria-hidden />
          <span>{lead ?? free}</span>
        </p>
        <div className="text-paper/80 hidden items-center gap-6 md:flex">
          {lead && <p>{free}</p>}
          {phone && (
            <a
              href={`tel:+91${phone}`}
              className="hover:text-paper flex items-center gap-1.5 underline-offset-4 hover:underline"
            >
              <Phone className="size-3.5" aria-hidden />
              {t('callOrWhatsapp', { phone: phone.replace(/(\d{5})(\d{5})/, '$1 $2') })}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
