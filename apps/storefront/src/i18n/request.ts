import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { DEFAULT_LOCALE, LANG_COOKIE, isLocale } from './config';

type Messages = { [key: string]: string | Messages };

/** Any key missing from gu/hi falls back to the English text instead of showing the key. */
function withFallback(base: Messages, over: Messages): Messages {
  const out: Messages = { ...base };
  for (const [k, v] of Object.entries(over)) {
    const b = base[k];
    out[k] = typeof v === 'object' && typeof b === 'object' ? withFallback(b, v) : v;
  }
  return out;
}

export default getRequestConfig(async () => {
  const value = (await cookies()).get(LANG_COOKIE)?.value;
  const locale = isLocale(value) ? value : DEFAULT_LOCALE;
  const en = (await import('../../messages/en.json')).default as Messages;
  const messages =
    locale === 'en'
      ? en
      : withFallback(en, (await import(`../../messages/${locale}.json`)).default as Messages);
  return { locale, messages, timeZone: 'Asia/Kolkata' };
});
