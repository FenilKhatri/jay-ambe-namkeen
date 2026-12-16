import { getTranslations } from 'next-intl/server';
import { getCategories, getSettings } from '@/lib/api/server';
import { whatsappHref } from '@/lib/contact';
import { FloatingWhatsApp } from './floating-whatsapp';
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
      coverageNote={settings.delivery.coverageNote || null}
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
      <div className="bg-herb-deep h-9" />
      <header className="bg-paper sticky top-0 z-40">
        <div className="container-page flex h-16 items-center md:h-[72px]">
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

  return <FloatingWhatsApp href={whatsappHref(contact.whatsapp)} label={t('chatWithUsOnWhatsapp')} />;
}
