'use client';

import { useEffect } from 'react';
import { LOCALE_TAGS, isLocale } from '@/i18n/config';

/** The root <html> is static (rendered before the cookie is read), so the lang attribute is set here. */
export function HtmlLang({ locale }: { locale: string }) {
  useEffect(() => {
    document.documentElement.lang = isLocale(locale) ? LOCALE_TAGS[locale] : 'en-IN';
  }, [locale]);
  return null;
}
