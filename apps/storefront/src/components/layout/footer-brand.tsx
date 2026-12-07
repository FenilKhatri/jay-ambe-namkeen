import { useTranslations } from 'next-intl';
import type { PublicSettingsDTO } from '@jan/shared';
import { FacebookIcon, InstagramIcon, YoutubeIcon } from '@/components/ui/brand-icons';
import { Logo } from './logo';

/** Logo, store description and social links. */
export function FooterBrand({ store, contact }: Pick<PublicSettingsDTO, 'store' | 'contact'>) {
  const t = useTranslations('components.layout.footerBrand');
  const socials = [
    { href: contact.facebook, label: t('facebook'), Icon: FacebookIcon },
    { href: contact.instagram, label: t('instagram'), Icon: InstagramIcon },
    { href: contact.youtube, label: t('youtube'), Icon: YoutubeIcon },
  ].filter(
    (
      s,
    ): s is {
      href: string;
      label: string;
      Icon: typeof InstagramIcon;
    } => Boolean(s.href),
  );

  return (
    <div className="flex flex-col items-start gap-7 lg:col-span-4 lg:border-r lg:border-[#D4B477]/20 lg:pr-12">
      <Logo
        name={store.storeName}
        logoUrl={store.logo?.url ?? null}
        size="lg"
        tone="paper-gold"
        subtitle={store.tagline}
      />

      <p className="max-w-[300px] text-[14px] leading-8 text-[#F7EFE2]/70">{store.description}</p>

      {socials.length > 0 && (
        <div className="mt-1">
          <p className="mb-4 text-[9px] font-semibold tracking-[0.25em] text-[#D9B77B] uppercase">
            {t('followOurJourney')}</p>

          <ul className="flex gap-3" aria-label={t('socialMedia')}>
            {socials.map(({ href, label, Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="group flex size-11 items-center justify-center border border-[#D4B477]/30 text-[#D9B77B] transition-all duration-300 hover:-translate-y-1 hover:border-[#D9B77B] hover:bg-[#D9B77B] hover:text-[#45101B]"
                >
                  <Icon className="size-[17px]" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
