import { getTranslations } from 'next-intl/server';
import { translate, type Translator } from './labels';

/** `useLabel` for async server components. */
export async function getLabel() {
  return translate((await getTranslations('labels')) as unknown as Translator);
}
