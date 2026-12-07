import { useTranslations } from 'next-intl';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { PublicSettingsDTO } from '@jan/shared';
import { STORE_LOCATION, prettyPhone, whatsappHref } from '@/lib/contact';
import { ContactRow, FooterColumn } from './footer-parts';

/** Phone, WhatsApp, email and location rows. */
export function FooterContact({ contact }: Pick<PublicSettingsDTO, 'contact'>) {
  const t = useTranslations('components.layout.footerContact');
  return (
    <FooterColumn title={t('letSConnect')}>
      <p className="mb-2 max-w-[260px] text-[13px] leading-7 text-[#F7EFE2]/55">
        {t('haveAQuestionWeD')}</p>

      {contact.phone && (
        <ContactRow
          href={`tel:+91${contact.phone}`}
          Icon={Phone}
          label={t('callUs')}
          value={prettyPhone(contact.phone)}
        />
      )}

      {contact.whatsapp && (
        <ContactRow
          href={whatsappHref(contact.whatsapp)}
          Icon={MessageCircle}
          label={t('whatsapp')}
          value={prettyPhone(contact.whatsapp)}
          external
        />
      )}

      {contact.email && (
        <ContactRow
          href={`mailto:${contact.email}`}
          Icon={Mail}
          label={t('email')}
          value={contact.email}
        />
      )}

      <ContactRow href="/contact" Icon={MapPin} label={t('location')} value={STORE_LOCATION} />
    </FooterColumn>
  );
}
