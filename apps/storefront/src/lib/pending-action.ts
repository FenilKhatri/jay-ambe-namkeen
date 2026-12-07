'use client';

/**
 * When a signed-out shopper taps "Add to cart", "Wishlist" or "Buy now", the intent is kept
 * in sessionStorage (it is not a credential) and replayed exactly once after sign-in.
 */
export type PendingAction =
  | { type: 'cart'; productId: string; variantId: string; quantity: number; buyNow?: boolean; label: string }
  | { type: 'wishlist'; productId: string; label: string };

const KEY = 'jan:pending-action';
const MAX_AGE_MS = 30 * 60 * 1000;

export function savePendingAction(action: PendingAction): void {
  sessionStorage.setItem(KEY, JSON.stringify({ action, at: Date.now() }));
}

/** Reads and removes the pending action atomically (so it can only run once). */
export function takePendingAction(): PendingAction | null {
  const raw = sessionStorage.getItem(KEY);
  if (!raw) return null;
  sessionStorage.removeItem(KEY);
  try {
    const parsed = JSON.parse(raw) as { action: PendingAction; at: number };
    return Date.now() - parsed.at < MAX_AGE_MS ? parsed.action : null;
  } catch {
    return null;
  }
}

export function loginUrl(returnTo: string): string {
  return `/login?returnTo=${encodeURIComponent(returnTo)}`;
}

/** Same-site paths only — prevents open redirects through ?returnTo=. */
export function safeReturnTo(value: string | null | undefined, fallback = '/'): string {
  return value && /^\/(?!\/)[^\s\\]*$/.test(value) ? value : fallback;
}
