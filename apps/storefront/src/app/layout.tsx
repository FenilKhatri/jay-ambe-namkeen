import type { Metadata, Viewport } from 'next';
import {
  Fraunces,
  Hanken_Grotesk,
  Noto_Sans_Devanagari,
  Noto_Sans_Gujarati,
  Noto_Serif_Devanagari,
  Noto_Serif_Gujarati,
  Playfair_Display,
} from 'next/font/google';
import { Suspense, type ReactNode } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { HtmlLang } from '@/components/layout/html-lang';
import { AppProviders } from '@/providers/app-providers';
import './globals.css';

const fraunces = Fraunces({
  variable: '--font-fraunces',
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz', 'SOFT'],
  display: 'swap',
});

const hanken = Hanken_Grotesk({
  variable: '--font-hanken',
  subsets: ['latin'],
  display: 'swap',
});

/** Storefront display face (the theme-store scope points --font-serif at it; admin keeps Fraunces). */
const playfair = Playfair_Display({
  variable: '--font-playfair',
  subsets: ['latin'],
  style: ['normal', 'italic'],
  display: 'swap',
});

/* Gujarati and Devanagari fallbacks: only downloaded when a page shows those scripts (unicode-range). */
const notoSansGu = Noto_Sans_Gujarati({ variable: '--font-noto-sans-gu', subsets: ['gujarati'], preload: false, display: 'swap' });
const notoSansHi = Noto_Sans_Devanagari({ variable: '--font-noto-sans-hi', subsets: ['devanagari'], preload: false, display: 'swap' });
const notoSerifGu = Noto_Serif_Gujarati({ variable: '--font-noto-serif-gu', subsets: ['gujarati'], preload: false, display: 'swap' });
const notoSerifHi = Noto_Serif_Devanagari({ variable: '--font-noto-serif-hi', subsets: ['devanagari'], preload: false, display: 'swap' });
const fontVars = [fraunces, hanken, playfair, notoSansGu, notoSansHi, notoSerifGu, notoSerifHi].map((f) => f.variable).join(' ');

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations('meta'), getLocale()]);
  return {
    metadataBase: new URL(siteUrl),
    title: { default: t('siteTitle'), template: `%s · ${t('siteName')}` },
    description: t('siteDescription'),
    openGraph: { type: 'website', siteName: t('siteName'), locale: `${locale}_IN` },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: '#5a0f1c',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en-IN" className={fontVars}>
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) inject attributes on body. */}
      <body className="flex min-h-dvh flex-col" suppressHydrationWarning>
        {/* The language comes from a cookie, so everything under it renders per request. */}
        <Suspense>
          <IntlRoot>{children}</IntlRoot>
        </Suspense>
      </body>
    </html>
  );
}

async function IntlRoot({ children }: { children: ReactNode }) {
  const [locale, t] = await Promise.all([getLocale(), getTranslations('common')]);
  return (
    <NextIntlClientProvider>
      <HtmlLang locale={locale} />
      <a
        href="#main"
        className="bg-ink text-paper sr-only z-[200] rounded-sm px-4 py-2 focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        {t('skipToContent')}
      </a>
      <AppProviders>{children}</AppProviders>
    </NextIntlClientProvider>
  );
}
