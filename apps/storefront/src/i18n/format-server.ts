import { getFormatter } from 'next-intl/server';
import { makeFormat } from './format';

/** `useFormat` for async server components. */
export async function getFormat() {
  return makeFormat((await getFormatter()) as never);
}
