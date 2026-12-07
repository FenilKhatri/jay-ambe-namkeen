import { getTranslations } from 'next-intl/server';
import { MessageCircle } from 'lucide-react';
import { getCategories, getSettings } from '@/lib/api/server';
import { whatsappHref } from '@/lib/contact';
import { Header } from './header';
import { Logo } from './logo';

/** Server wrapper: loads public settings + categories for the header. */
export async function SiteHeader() {
  const [settings, categories] = await Promise.all([getSettings(), getCategories()]);

  return (
    <Header
      storeName={settings.store.storeName}
      tagline={settings.store.tagline}
      logoUrl={settings.store.logo?.url ?? null}
      announcement={settings.store.announcement}
      categories={categories.map((c) => ({
        name: c.name,
        slug: c.slug,
      }))}
      freeDeliveryThreshold={settings.delivery.freeDeliveryThreshold}
      phone={settings.contact.phone ?? settings.contact.whatsapp}
    />
  );
}

export function HeaderFallback() {
  return (
    <>
      <div className="bg-herb-deep h-10" />
      <header className="bg-ivory/95 sticky top-0 z-40">
        <div className="container-page flex h-[72px] items-center md:h-[88px]">
          <Logo tone="brand" />
        </div>
      </header>
    </>
  );
}

/* =========================================================
   FLOATING WHATSAPP BUTTON
========================================================= */

export async function WhatsAppButton() {
  const t = await getTranslations('components.layout.siteChrome');
  const { contact } = await getSettings();

  if (!contact.whatsapp) return null;

  return (
    <a
      href={whatsappHref(contact.whatsapp)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('chatWithUsOnWhatsapp')}
      className="fixed right-5 bottom-5 z-30 inline-flex size-13 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_8px_28px_rgb(0_0_0/0.2)] transition-transform duration-300 hover:-translate-y-1"
    >
      <MessageCircle className="size-6" strokeWidth={1.8} />
    </a>
  );
}
