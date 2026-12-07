import { useTranslations } from 'next-intl';

/**
 * Fixed English labels that live in constants (shared status maps, nav arrays, zod messages)
 * are translated by their text: "Out for delivery" -> labels.outForDelivery.
 * Unknown text is returned as-is, so a new label shows in English until it is added.
 */
export function labelKey(text: string) {
  const words = text.match(/[A-Za-z0-9]+/g) ?? [];
  return words
    .slice(0, 8)
    .map((w, i) => (i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase()))
    .join('');
}

export type Translator = ReturnType<typeof useTranslations<'labels'>>;

export function translate(t: Translator) {
  // Accepts any node so it can wrap props that are sometimes JSX; only plain strings are looked up.
  return <T>(text: T): T => {
    if (typeof text !== 'string' || !text) return text;
    const key = labelKey(text);
    return (key && t.has(key as never) ? t(key as never) : text) as T;
  };
}

/** For components (client or non-async server). */
export function useLabel() {
  return translate(useTranslations('labels'));
}
