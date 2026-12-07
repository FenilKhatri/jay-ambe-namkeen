import { Award, ClipboardList, Flame, Gem, Handshake, Heart, Leaf, Package, Search, ShieldCheck, ShoppingBag, ShoppingCart, Smile, Truck, Wallet, type LucideIcon } from 'lucide-react';
import { Bodoni_Moda, Jost } from 'next/font/google';
import type { HomeSectionDTO } from '@jan/shared';

/* ==========================================================================
 * DESIGN SYSTEM
 * Garnet, peacock green and zari gold, drawn from Gujarati textiles.
 * Shapes: the jharokha arch, the jali screen and the bandhani dot cluster.
 * ========================================================================== */

export const display = Bodoni_Moda({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  display: 'swap',
});

export const sans = Jost({ subsets: ['latin'], display: 'swap' });

export const FOIL_GOLD =
  'bg-[linear-gradient(100deg,#C59A48_0%,#F8E7B4_28%,#CFA655_52%,#FFF1C8_74%,#BE9344_100%)] bg-clip-text text-transparent';
export const FOIL_WINE =
  'bg-[linear-gradient(100deg,#4E0B1B_0%,#A3304B_48%,#5C0F22_100%)] bg-clip-text text-transparent';
export const BRASS_RING =
  'bg-[conic-gradient(from_210deg,#8C6A2F,#F8E7B5,#A67C34,#FBEFC8,#8C6A2F,#E2C27A,#8C6A2F)]';
export const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A15A]';
export const EASE = 'ease-[cubic-bezier(.22,1,.36,1)]';

/** Jali: interlocking circles, like a carved stone screen. */
export const JALI = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72' fill='none' stroke='%23E3C27C'%3E%3Ccircle cx='36' cy='36' r='36'/%3E%3Ccircle r='36'/%3E%3Ccircle cx='72' r='36'/%3E%3Ccircle cy='72' r='36'/%3E%3Ccircle cx='72' cy='72' r='36'/%3E%3C/svg%3E")`;

/** Bandhani: diamonds of tie-dye dots. */
export const BANDHANI = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='56' fill='%23E3C27C'%3E%3Ccircle cx='28' cy='14' r='1.6'/%3E%3Ccircle cx='21' cy='21' r='1.6'/%3E%3Ccircle cx='35' cy='21' r='1.6'/%3E%3Ccircle cx='14' cy='28' r='1.6'/%3E%3Ccircle cx='28' cy='28' r='2.4'/%3E%3Ccircle cx='42' cy='28' r='1.6'/%3E%3Ccircle cx='21' cy='35' r='1.6'/%3E%3Ccircle cx='35' cy='35' r='1.6'/%3E%3Ccircle cx='28' cy='42' r='1.6'/%3E%3C/svg%3E")`;

export const ICONS: Record<string, LucideIcon> = {
  leaf: Leaf,
  award: Award,
  gem: Gem,
  handshake: Handshake,
  bag: ShoppingBag,
  heart: Heart,
  package: Package,
  truck: Truck,
  smile: Smile,
  flame: Flame,
  shield: ShieldCheck,
  search: Search,
  cart: ShoppingCart,
  clipboard: ClipboardList,
  wallet: Wallet,
};

/**
 * Each step's arch photo, picked by the step's icon in admin; unknown icons show the icon instead.
 * Studio shots are multiplied onto the arch beige so their white backdrops match the section.
 */
export const PROCESS_PHOTOS: Record<string, { src: string; position?: string; natural?: boolean }> = {
  search: { src: '/images/process/browse.jpg' },
  cart: { src: '/images/process/cart.jpg' },
  bag: { src: '/images/process/order.jpg' },
  clipboard: { src: '/images/process/order.jpg' },
  truck: { src: '/images/process/delivery.jpg' },
  package: { src: '/images/process/delivery.jpg' },
  smile: { src: '/images/hero/hero-1.jpg', position: 'object-[70%_center]', natural: true },
};

export type Section<K extends HomeSectionDTO['key']> = Extract<HomeSectionDTO, { key: K }>;

/** When a heading has no accent, its last word becomes the accent ("A Simple 5-Step Process"). */
export function splitAccent(
  title: string | null | undefined,
  accent: string | null | undefined,
): { title: string; accent: string | null } {
  if (accent || !title) return { title: title ?? '', accent: accent ?? null };
  const text = title.trim();
  const i = text.lastIndexOf(' ');
  return i > 0
    ? { title: text.slice(0, i), accent: text.slice(i + 1) }
    : { title: text, accent: null };
}
