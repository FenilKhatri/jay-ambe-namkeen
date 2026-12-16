'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { CartDTO } from '@jan/shared';
import { useToast } from '@/components/ui/toast';
import { api, errorMessage } from '@/lib/api/client';
import { changeGuestLine, GUEST_CART_KEY, readGuestCart, writeGuestCart, type GuestCartLine } from '@/lib/guest-cart';
import { loginUrl, savePendingAction, takePendingAction, type PendingAction } from '@/lib/pending-action';
import { useSession } from './session-provider';

interface ShopApi {
  cart: CartDTO | null;
  cartLoading: boolean;
  busy: ReadonlySet<string>;
  wishlist: ReadonlySet<string>;
  quantityOf: (variantId: string) => number;
  addToCart: (input: { productId: string; variantId: string; quantity?: number; label: string; buyNow?: boolean }) => Promise<void>;
  setQuantity: (variantId: string, quantity: number) => Promise<void>;
  toggleWishlist: (productId: string, label: string) => Promise<void>;
  setCart: (cart: CartDTO) => void;
  reloadCart: () => Promise<void>;
}

const ShopContext = createContext<ShopApi | null>(null);

/**
 * Cart and wishlist. Signed-in customers use the cart saved on the server. Guests can fill a
 * cart without an account: it is kept in this browser as ids and quantities, priced by the API
 * on every change, and moved into their account the moment they sign in. Every price shown
 * comes from the API either way. The wishlist still needs an account.
 */
export function ShopProvider({ children }: { children: ReactNode }) {
  const t = useTranslations('providers.shopProvider');
  const { user, status } = useSession();
  const { toast } = useToast();
  const router = useRouter();
  const [cart, setCart] = useState<CartDTO | null>(null);
  const [cartLoading, setCartLoading] = useState(false);
  const [wishlist, setWishlist] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const isCustomer = user?.kind === 'customer';
  // Until the session is known, treat the visitor as a guest: anything they add is merged into
  // their account if it turns out they are signed in.
  const isGuest = !user;

  const mark = (key: string, on: boolean) =>
    setBusy((prev) => {
      const next = new Set(prev);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });

  const reloadCart = useCallback(async () => {
    setCartLoading(true);
    try {
      setCart(await api<CartDTO>('/account/cart'));
    } catch {
      setCart(null);
    } finally {
      setCartLoading(false);
    }
  }, []);

  const priceGuestCart = useCallback(async (lines: GuestCartLine[]) => {
    if (lines.length === 0) {
      setCart(null);
      return;
    }
    setCart(await api<CartDTO>('/cart/preview', { method: 'POST', body: { items: lines } }));
  }, []);

  // Guests: show the cart kept in this browser, and follow changes made in other tabs.
  useEffect(() => {
    if (status !== 'anonymous') return;
    const load = () => {
      setCartLoading(true);
      priceGuestCart(readGuestCart())
        .catch(() => setCart(null))
        .finally(() => setCartLoading(false));
    };
    load();
    const onStorage = (e: StorageEvent) => e.key === GUEST_CART_KEY && load();
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [status, priceGuestCart]);

  const changeGuestCart = useCallback(
    async (line: GuestCartLine, mode: 'add' | 'set') => {
      const before = readGuestCart();
      const next = changeGuestLine(before, line, mode);
      writeGuestCart(next);
      try {
        await priceGuestCart(next);
      } catch (err) {
        writeGuestCart(before);
        throw err;
      }
    },
    [priceGuestCart],
  );

  const requireCustomer = useCallback(
    (action: PendingAction): boolean => {
      if (status === 'loading') return false;
      if (!user) {
        savePendingAction(action);
        router.push(loginUrl(`${window.location.pathname}${window.location.search}`));
        return false;
      }
      if (user.kind !== 'customer') {
        toast({ tone: 'info', title: t('shoppingIsForCustomerAccounts'), description: t('youAreSignedInAs') });
        return false;
      }
      return true;
    },
    [router, status, toast, user],
  );

  const runAdd = useCallback(
    async (productId: string, variantId: string, quantity: number, label: string, buyNow?: boolean) => {
      mark(variantId, true);
      try {
        setCart(await api<CartDTO>('/account/cart/items', { method: 'POST', body: { productId, variantId, quantity } }));
        if (buyNow) router.push('/checkout');
        else toast({ tone: 'success', title: t('addedToCart'), description: label });
      } catch (err) {
        toast({ tone: 'error', title: t('couldNotAddToCart'), description: errorMessage(err) });
      } finally {
        mark(variantId, false);
      }
    },
    [router, toast],
  );

  const runToggleWishlist = useCallback(
    async (productId: string, label: string) => {
      mark(`w:${productId}`, true);
      try {
        const res = await api<{ wishlisted: boolean }>('/account/wishlist/toggle', { method: 'POST', body: { productId } });
        setWishlist((prev) => {
          const next = new Set(prev);
          if (res.wishlisted) next.add(productId);
          else next.delete(productId);
          return next;
        });
        toast({ tone: 'success', title: res.wishlisted ? t('savedToWishlist') : t('removedFromWishlist'), description: label });
      } catch (err) {
        toast({ tone: 'error', title: t('wishlistNotUpdated'), description: errorMessage(err) });
      } finally {
        mark(`w:${productId}`, false);
      }
    },
    [toast],
  );

  // Load cart + wishlist for customers; then replay any action saved before sign-in (once).
  useEffect(() => {
    if (!isCustomer) return;
    let cancelled = false;
    void (async () => {
      // Bring along anything added before signing in, then forget the browser copy.
      const guestLines = readGuestCart();
      if (guestLines.length > 0) {
        writeGuestCart([]);
        for (const line of guestLines) {
          await api<CartDTO>('/account/cart/items', { method: 'POST', body: line }).catch(() => undefined);
        }
      }
      await reloadCart();
      const wl = await api<{ productIds: string[] }>('/account/wishlist').catch((): { productIds: string[] } => ({ productIds: [] }));
      if (cancelled) return;
      setWishlist(new Set(wl.productIds));
      const pending = takePendingAction();
      if (pending?.type === 'cart') await runAdd(pending.productId, pending.variantId, pending.quantity, pending.label, pending.buyNow);
      if (pending?.type === 'wishlist' && !wl.productIds.includes(pending.productId)) await runToggleWishlist(pending.productId, pending.label);
    })();
    return () => {
      cancelled = true;
      // Sign-out: drop the previous customer's cart and wishlist.
      setCart(null);
      setWishlist(new Set());
    };
  }, [isCustomer, reloadCart, runAdd, runToggleWishlist]);

  const addToCart: ShopApi['addToCart'] = async ({ productId, variantId, quantity = 1, label, buyNow }) => {
    if (isGuest) {
      mark(variantId, true);
      try {
        await changeGuestCart({ productId, variantId, quantity }, 'add');
        // Checking out needs an account: sign in (or register) and come straight back to it.
        if (buyNow) router.push(loginUrl('/checkout'));
        else toast({ tone: 'success', title: t('addedToCart'), description: label });
      } catch (err) {
        toast({ tone: 'error', title: t('couldNotAddToCart'), description: errorMessage(err) });
      } finally {
        mark(variantId, false);
      }
      return;
    }
    if (!requireCustomer({ type: 'cart', productId, variantId, quantity, label, buyNow })) return;
    await runAdd(productId, variantId, quantity, label, buyNow);
  };

  const setQuantity: ShopApi['setQuantity'] = async (variantId, quantity) => {
    if (isGuest) {
      const line = readGuestCart().find((l) => l.variantId === variantId);
      if (!line) return;
      mark(variantId, true);
      try {
        await changeGuestCart({ ...line, quantity }, 'set');
      } catch (err) {
        toast({ tone: 'error', title: t('cartNotUpdated'), description: errorMessage(err) });
      } finally {
        mark(variantId, false);
      }
      return;
    }
    mark(variantId, true);
    try {
      setCart(await api<CartDTO>(`/account/cart/items/${variantId}`, { method: 'PUT', body: { quantity } }));
    } catch (err) {
      toast({ tone: 'error', title: t('cartNotUpdated'), description: errorMessage(err) });
      await reloadCart();
    } finally {
      mark(variantId, false);
    }
  };

  const toggleWishlist: ShopApi['toggleWishlist'] = async (productId, label) => {
    if (!requireCustomer({ type: 'wishlist', productId, label })) return;
    await runToggleWishlist(productId, label);
  };

  const quantityOf = (variantId: string) => cart?.items.find((i) => i.variantId === variantId)?.quantity ?? 0;

  return (
    <ShopContext.Provider value={{ cart, cartLoading, busy, wishlist, quantityOf, addToCart, setQuantity, toggleWishlist, setCart, reloadCart }}>
      {children}
    </ShopContext.Provider>
  );
}

export function useShop(): ShopApi {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop must be used inside ShopProvider');
  return ctx;
}
