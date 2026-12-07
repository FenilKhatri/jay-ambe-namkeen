export const LOCALES = ['en', 'gu', 'hi'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

/** Cookie that remembers the chosen language; `?lang=` in any URL sets it. */
export const LANG_COOKIE = 'lang';

export const LOCALE_NAMES: Record<Locale, string> = { en: 'English', gu: 'ગુજરાતી', hi: 'हिन्दी' };

/** BCP 47 tags for <html lang> and Intl formatting. */
export const LOCALE_TAGS: Record<Locale, string> = { en: 'en-IN', gu: 'gu-IN', hi: 'hi-IN' };

export const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale);
