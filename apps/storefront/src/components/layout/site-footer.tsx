import { getTranslations } from 'next-intl/server';
import { ArrowUpRight, Heart } from 'lucide-react';
import Link from 'next/link';
import { getCategories, getSettings } from '@/lib/api/server';
import { FooterBrand } from './footer-brand';
import { FooterContact } from './footer-contact';
import { FooterColumn, FooterLink } from './footer-parts';
import { LotusMark } from './logo';

export async function SiteFooter() {
  const t = await getTranslations('components.layout.siteFooter');
  const [settings, categories] = await Promise.all([getSettings(), getCategories()]);

  const { store, contact } = settings;

  return (
    <footer className="relative isolate overflow-hidden bg-[#45101B] text-[#F7EFE2]">
      {/* Atmospheric background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-56 -right-48 h-[700px] w-[700px] rounded-full border border-[#D4B477]/[0.10]" />
        <div className="absolute -top-32 -right-24 h-[500px] w-[500px] rounded-full border border-[#D4B477]/[0.08]" />
        <div className="absolute -bottom-64 -left-48 h-[650px] w-[650px] rounded-full border border-[#D4B477]/[0.08]" />

        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_0%,rgb(255_255_255/0.055),transparent_55%)]" />
      </div>

      <div className="container-page relative">
        {/* Top brand statement */}
        <div className="border-b border-[#D4B477]/25 py-14">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <span className="mb-6 flex items-center gap-3 text-[9px] font-semibold tracking-[0.3em] text-[#D9B77B] uppercase">
                <span className="h-px w-9 bg-[#D9B77B]" />
                {t('moreThanJustAStore')}</span>

              <h2 className="max-w-4xl font-serif text-5xl leading-[1.06] tracking-[-0.035em] text-[#F8F0E4">
                {t.rich('rootedInTraditionMadeFor', { br0: () => <br />, em1: (c) => <em className="font-normal text-[#D9B77B]">{c}</em> })}</h2>
            </div>

            <div className="lg:col-span-4">
              <p className="max-w-sm text-[14px] leading-8 text-[#F7EFE2]/65">
                {t('discoverThoughtfulCreationsTimelessTraditions')}</p>
            </div>
          </div>
        </div>

        {/* Main footer content */}
        <div className="grid gap-14 py-14 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          {/* Brand column */}
          <FooterBrand store={store} contact={contact} />

          {/* Quick links */}
          <div className="lg:col-span-2">
            <FooterColumn title={t('explore')}>
              <FooterLink href="/">{t('home')}</FooterLink>
              <FooterLink href="/products">{t('shopAll')}</FooterLink>
              <FooterLink href="/categories">{t('categories')}</FooterLink>

              {categories.slice(0, 2).map((c) => (
                <FooterLink key={c.slug} href={`/categories/${c.slug}`}>
                  {c.name}
                </FooterLink>
              ))}

              <FooterLink href="/about">{t('ourStory')}</FooterLink>
              <FooterLink href="/contact">{t('contact')}</FooterLink>
            </FooterColumn>
          </div>

          {/* Policies */}
          <div className="lg:col-span-2">
            <FooterColumn title={t('information')}>
              <FooterLink href="/privacy-policy">{t('privacyPolicy')}</FooterLink>
              <FooterLink href="/terms">{t('termsConditions')}</FooterLink>
              <FooterLink href="/return-policy">{t('returnPolicy')}</FooterLink>
              <FooterLink href="/shipping-policy">{t('shippingPolicy')}</FooterLink>
              <FooterLink href="/account/orders">{t('trackAnOrder')}</FooterLink>
            </FooterColumn>
          </div>

          {/* Contact */}
          <div className="lg:col-span-4">
            <FooterContact contact={contact} />
          </div>
        </div>

        {/* Decorative footer divider */}
        <div className="relative flex items-center justify-center">
          <span className="h-px flex-1 bg-[#D4B477]/30" />

          <LotusMark className="mx-5 h-9 w-14 text-[#D9B77B]" />

          <span className="h-px flex-1 bg-[#D4B477]/30" />
        </div>

        {/* Bottom copyright */}
        <div className="flex flex-col gap-5 py-8 text-[11px] text-[#F7EFE2]/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            {t('allRightsReserved', { value: new Date().getFullYear(), storeName: store.storeName })}</p>

          <p className="flex items-center gap-2">
            {t('madeWith')}<Heart aria-label={t('love')} className="size-3.5 fill-[#E0393E] text-[#E0393E]" />
            {t('inGujarat')}</p>

          <Link
            href="/"
            className="group inline-flex items-center gap-2 transition-colors hover:text-[#D9B77B]"
          >
            {t('backToTop')}<ArrowUpRight
              size={14}
              className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </Link>
        </div>
      </div>
    </footer>
  );
}
