import { useTranslations } from 'next-intl';
import { MapPin, Phone } from 'lucide-react';
import { formatPaise } from '@jan/shared';
import { cn } from '@/lib/cn';

interface AnnouncementBarProps {
  announcement: string | null;
  /** Settings → delivery → coverage note, e.g. "Currently delivering in and around Himmatnagar". */
  coverageNote: string | null;
  freeDeliveryThreshold: number;
  phone: string | null;
  /** Home page: sits over the hero photograph instead of on its own green strip. */
  overlay?: boolean;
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
  overlay = false,
}: AnnouncementBarProps) {
  const t = useTranslations('components.layout.announcementBar');
  const lead = announcement ?? coverageNote;
  const free =
    freeDeliveryThreshold > 0
      ? t('freeDeliveryOver', { paise: formatPaise(freeDeliveryThreshold) })
      : t('freeDeliveryOnEveryOrder');
  return (
    <div
      className={cn(
        'text-paper relative z-50 text-[13px] leading-tight',
        overlay ? 'border-paper/10 border-b bg-transparent' : 'bg-herb-deep',
      )}
    >
      <div className="container-page flex h-9 items-center justify-center gap-6 md:justify-between">
        <p className="flex min-w-0 items-center gap-2">
          <MapPin className="text-gold hidden size-3.5 shrink-0 sm:block" aria-hidden />
          <span className="truncate">{lead ?? free}</span>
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
