import { getTranslations } from 'next-intl/server';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { FacebookIcon, InstagramIcon, YoutubeIcon } from '@/components/ui/brand-icons';
import { getCategories, getSettings } from '@/lib/api/server';
import { prettyPhone, STORE_LOCATION, whatsappHref } from '@/lib/contact';
import { BrandMark } from './logo';
import { NewsletterForm } from './newsletter-form';

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-paper text-[1.05rem] font-semibold tracking-normal [font-stretch:100%]">
        {title}
      </h2>
      <ul className="mt-4 flex flex-col gap-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        className="text-paper/70 hover:text-paper text-[15px] underline-offset-4 transition-colors hover:underline"
      >
        {children}
      </Link>
    </li>
  );
}

export async function SiteFooter() {
  const t = await getTranslations('components.layout.siteFooter');
  const [settings, categories] = await Promise.all([getSettings(), getCategories()]);
  const { store, contact, delivery } = settings;
  const socials = [
    { href: contact.instagram, label: 'Instagram', Icon: InstagramIcon },
    { href: contact.facebook, label: 'Facebook', Icon: FacebookIcon },
    { href: contact.youtube, label: 'YouTube', Icon: YoutubeIcon },
  ].filter((s): s is { href: string; label: string; Icon: typeof InstagramIcon } =>
    Boolean(s.href),
  );

  return (
    <footer className="bg-herb-deep text-paper">
      <div className="container-page grid gap-12 pt-16 pb-12 md:pt-20 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5 lg:pr-10">
          <div className="flex items-center gap-3">
            <BrandMark inverse className="size-11" />
            <p className="text-[1.6rem] leading-none font-semibold tracking-[-0.03em] [font-stretch:82%]">
              {store.storeName}
            </p>
          </div>
          <p className="text-paper/70 mt-5 max-w-sm text-[15px] leading-relaxed">
            {store.description}
          </p>

          <div className="mt-10 max-w-md">
            <h2 className="text-[1.05rem] font-semibold tracking-normal [font-stretch:100%]">
              {t('newsletterTitle')}
            </h2>
            <p className="text-paper/60 mt-1.5 mb-4 text-[14px]">{t('newsletterNote')}</p>
            <NewsletterForm tone="dark" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:col-span-7">
          <Column title={t('shop')}>
            <FooterLink href="/products">{t('allSnacks')}</FooterLink>
            {categories.map((c) => (
              <FooterLink key={c.slug} href={`/categories/${c.slug}`}>
                {c.name}
              </FooterLink>
            ))}
          </Column>
          <Column title={t('help')}>
            <FooterLink href="/account/orders">{t('trackAnOrder')}</FooterLink>
            <FooterLink href="/shipping-policy">{t('shippingPolicy')}</FooterLink>
            <FooterLink href="/return-policy">{t('returnPolicy')}</FooterLink>
            <FooterLink href="/contact">{t('contact')}</FooterLink>
            <FooterLink href="/about">{t('ourStory')}</FooterLink>
          </Column>
          <div className="col-span-2 sm:col-span-1">
            <Column title={t('talkToUs')}>
              {contact.phone && (
                <li>
                  <a
                    href={`tel:+91${contact.phone}`}
                    className="text-paper/80 hover:text-paper flex items-center gap-2.5 text-[15px]"
                  >
                    <Phone className="text-gold size-4" aria-hidden />
                    {prettyPhone(contact.phone)}
                  </a>
                </li>
              )}
              {contact.whatsapp && (
                <li>
                  <a
                    href={whatsappHref(contact.whatsapp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-paper/80 hover:text-paper flex items-center gap-2.5 text-[15px]"
                  >
                    <MessageCircle className="text-gold size-4" aria-hidden />
                    {t('whatsappUs')}
                  </a>
                </li>
              )}
              {contact.email && (
                <li>
                  <a
                    href={`mailto:${contact.email}`}
                    className="text-paper/80 hover:text-paper text-[15px] break-all"
                  >
                    {contact.email}
                  </a>
                </li>
              )}
              <li className="text-paper/80 flex gap-2.5 text-[15px] leading-snug">
                <MapPin className="text-gold mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  {STORE_LOCATION}
                  {delivery.coverageNote && (
                    <span className="text-paper/55 mt-1 block text-[13.5px]">
                      {delivery.coverageNote}
                    </span>
                  )}
                </span>
              </li>
            </Column>
            {socials.length > 0 && (
              <ul className="mt-6 flex gap-2" aria-label={t('socialMedia')}>
                {socials.map(({ href, label, Icon }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                      className="border-paper/25 hover:bg-paper hover:text-herb-deep flex size-10 items-center justify-center rounded-full border transition-colors"
                    >
                      <Icon className="size-4" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="border-paper/15 border-t">
        <div className="container-page text-paper/55 flex flex-col gap-3 py-6 text-[13.5px] sm:flex-row sm:items-center sm:justify-between">
          <p>
            {t('allRightsReserved', {
              value: new Date().getFullYear(),
              storeName: store.storeName,
            })}
          </p>
          <nav aria-label={t('legal')} className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/privacy-policy" className="hover:text-paper">
              {t('privacyPolicy')}
            </Link>
            <Link href="/terms" className="hover:text-paper">
              {t('termsConditions')}
            </Link>
            <span>{t('madeInHimmatnagar')}</span>
          </nav>
        </div>
      </div>
    </footer>
  );
}
