import { MAX_CART_QUANTITY, MAX_GUEST_CART_LINES } from '@jan/shared';

/**
 * The cart of someone who has not signed in, kept in this browser. It holds only ids and
 * quantities: prices, stock and totals always come from the API's preview endpoint.
 */
export interface GuestCartLine {
  productId: string;
  variantId: string;
  quantity: number;
}

const KEY = 'jay-ambe:guest-cart';

export function readGuestCart(): GuestCartLine[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (l): l is GuestCartLine =>
          typeof l?.productId === 'string' &&
          typeof l?.variantId === 'string' &&
          Number.isInteger(l?.quantity) &&
          l.quantity > 0,
      )
      .slice(0, MAX_GUEST_CART_LINES);
  } catch {
    return [];
  }
}

export function writeGuestCart(lines: GuestCartLine[]): void {
  try {
    if (lines.length === 0) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, JSON.stringify(lines.slice(0, MAX_GUEST_CART_LINES)));
  } catch {
    /* storage unavailable (private mode): the cart lasts for this page view only */
  }
}

export const GUEST_CART_KEY = KEY;

/** Adds to a line (or creates it); a quantity of 0 removes the line. */
export function changeGuestLine(
  lines: GuestCartLine[],
  line: GuestCartLine,
  mode: 'add' | 'set',
): GuestCartLine[] {
  const existing = lines.find((l) => l.variantId === line.variantId);
  const quantity = Math.min(
    MAX_CART_QUANTITY,
    mode === 'add' ? (existing?.quantity ?? 0) + line.quantity : line.quantity,
  );
  if (quantity <= 0) return lines.filter((l) => l.variantId !== line.variantId);
  if (existing) return lines.map((l) => (l.variantId === line.variantId ? { ...l, quantity } : l));
  return [...lines, { ...line, quantity }];
}
