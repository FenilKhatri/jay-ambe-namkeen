'use client';

import {
  ArrowLeft,
  ArrowRight,
  Award,
  ClipboardList,
  Flame,
  Gem,
  Handshake,
  Heart,
  Leaf,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Smile,
  Star,
  Truck,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Bodoni_Moda, Jost } from 'next/font/google';
import Image from 'next/image';
import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import type { HomeSectionDTO } from '@jan/shared';
import { ProductGrid } from '@/components/product/product-card';
import { cn } from '@/lib/cn';

/* ==========================================================================
 * DESIGN SYSTEM
 * Garnet, peacock green and zari gold, drawn from Gujarati textiles.
 * Shapes: the jharokha arch, the jali screen and the bandhani dot cluster.
 * ========================================================================== */

const display = Bodoni_Moda({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  display: 'swap',
});

const sans = Jost({ subsets: ['latin'], display: 'swap' });

const FOIL_GOLD =
  'bg-[linear-gradient(100deg,#C59A48_0%,#F8E7B4_28%,#CFA655_52%,#FFF1C8_74%,#BE9344_100%)] bg-clip-text text-transparent';
const FOIL_WINE =
  'bg-[linear-gradient(100deg,#4E0B1B_0%,#A3304B_48%,#5C0F22_100%)] bg-clip-text text-transparent';
const BRASS_RING =
  'bg-[conic-gradient(from_210deg,#8C6A2F,#F8E7B5,#A67C34,#FBEFC8,#8C6A2F,#E2C27A,#8C6A2F)]';
const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A15A]';
const EASE = 'ease-[cubic-bezier(.22,1,.36,1)]';

/** Jali: interlocking circles, like a carved stone screen. */
const JALI = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72' fill='none' stroke='%23E3C27C'%3E%3Ccircle cx='36' cy='36' r='36'/%3E%3Ccircle r='36'/%3E%3Ccircle cx='72' r='36'/%3E%3Ccircle cy='72' r='36'/%3E%3Ccircle cx='72' cy='72' r='36'/%3E%3C/svg%3E")`;

/** Bandhani: diamonds of tie-dye dots. */
const BANDHANI = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='56' fill='%23E3C27C'%3E%3Ccircle cx='28' cy='14' r='1.6'/%3E%3Ccircle cx='21' cy='21' r='1.6'/%3E%3Ccircle cx='35' cy='21' r='1.6'/%3E%3Ccircle cx='14' cy='28' r='1.6'/%3E%3Ccircle cx='28' cy='28' r='2.4'/%3E%3Ccircle cx='42' cy='28' r='1.6'/%3E%3Ccircle cx='21' cy='35' r='1.6'/%3E%3Ccircle cx='35' cy='35' r='1.6'/%3E%3Ccircle cx='28' cy='42' r='1.6'/%3E%3C/svg%3E")`;

const ICONS: Record<string, LucideIcon> = {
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
const PROCESS_PHOTOS: Record<string, { src: string; position?: string; natural?: boolean }> = {
  search: { src: '/images/process/browse.jpg' },
  cart: { src: '/images/process/cart.jpg' },
  bag: { src: '/images/process/order.jpg' },
  clipboard: { src: '/images/process/order.jpg' },
  truck: { src: '/images/process/delivery.jpg' },
  package: { src: '/images/process/delivery.jpg' },
  smile: { src: '/images/hero/hero-1.jpg', position: 'object-[70%_center]', natural: true },
};

type Section<K extends HomeSectionDTO['key']> = Extract<HomeSectionDTO, { key: K }>;

/** When a heading has no accent, its last word becomes the accent ("A Simple 5-Step Process"). */
function splitAccent(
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

/* ==========================================================================
 * MOTION HELPERS
 * ========================================================================== */

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribeToMotion(notify: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribeToMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
}

/** Returns [ref, visible right now, has ever been visible]. */
function useInView<T extends Element>(threshold = 0.25) {
  const ref = useRef<T>(null);
  const [view, setView] = useState({ now: false, ever: false });

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) =>
        setView((v) => ({ now: entry.isIntersecting, ever: v.ever || entry.isIntersecting })),
      { threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  return [ref, view.now, view.ever] as const;
}

/** Mouse-driven 3D tilt. Children read the --rx and --ry variables. */
function tilt(max: number) {
  return {
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'mouse') return;
      const el = e.currentTarget;
      const box = el.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width - 0.5;
      const y = (e.clientY - box.top) / box.height - 0.5;
      el.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`);
    },
    onPointerLeave: (e: ReactPointerEvent<HTMLElement>) => {
      e.currentTarget.style.removeProperty('--rx');
      e.currentTarget.style.removeProperty('--ry');
    },
  };
}

/** Horizontal swipe or drag, without triggering the link underneath. */
function useSwipe(onStep: (direction: 1 | -1) => void) {
  const startX = useRef<number | null>(null);
  const swiped = useRef(false);

  return {
    onPointerDown: (e: ReactPointerEvent) => {
      startX.current = e.clientX;
      swiped.current = false;
    },
    onPointerUp: (e: ReactPointerEvent) => {
      if (startX.current === null) return;
      const distance = e.clientX - startX.current;
      startX.current = null;
      if (Math.abs(distance) < 45) return;
      swiped.current = true;
      onStep(distance < 0 ? 1 : -1);
    },
    onPointerCancel: () => {
      startX.current = null;
    },
    onClickCapture: (e: ReactMouseEvent) => {
      if (!swiped.current) return;
      swiped.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}

/**
 * Gold dust drawn in true 3D on a canvas (no libraries).
 * "ring" is a slowly turning halo; "drift" is dust rising through light.
 * It only animates while on screen and holds still for reduced motion.
 */
function GoldDust({
  shape,
  count,
  className,
}: {
  shape: 'ring' | 'drift';
  count: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 32;
    const brush = sprite.getContext('2d');
    if (!canvas || !ctx || !brush) return;

    const glow = brush.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, 'rgba(255,241,200,1)');
    glow.addColorStop(0.22, 'rgba(236,196,108,0.85)');
    glow.addColorStop(1, 'rgba(201,150,60,0)');
    brush.fillStyle = glow;
    brush.fillRect(0, 0, 32, 32);

    const TAU = Math.PI * 2;
    const amount = window.innerWidth < 768 ? Math.round(count / 2) : count;
    const points = Array.from({ length: amount }, () => {
      const size = 1.6 + Math.random() ** 4 * 9;
      if (shape === 'drift') {
        return { x: Math.random(), y: Math.random(), z: Math.random(), size };
      }
      const around = Math.random() * TAU;
      const across = Math.random() * TAU;
      const thickness = 0.36 * Math.random() ** 0.8;
      const radius = 1 + thickness * Math.cos(across);
      return {
        x: radius * Math.cos(around),
        y: thickness * Math.sin(across),
        z: radius * Math.sin(around),
        size,
      };
    });

    let width = 0;
    let height = 0;
    let frame = 0;
    let visible = false;
    const pointer = { x: 0, y: 0 };
    const eased = { x: 0, y: 0 };

    const draw = (time: number) => {
      eased.x += (pointer.x - eased.x) * 0.04;
      eased.y += (pointer.y - eased.y) * 0.04;
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      if (shape === 'drift') {
        for (const p of points) {
          const rise = (((p.y - time * 0.000012 * (0.4 + p.z)) % 1) + 1) % 1;
          const sway = Math.sin(time * 0.0004 + p.x * 20) * 12;
          const x = p.x * width + sway + eased.x * 40 * p.z;
          const size = p.size * (0.5 + p.z);
          ctx.globalAlpha = Math.sin(rise * Math.PI) * (0.2 + p.z * 0.55);
          ctx.drawImage(sprite, x - size / 2, rise * height - size / 2, size, size);
        }
        return;
      }

      const spin = time * 0.00013 + eased.x * 0.5;
      const pitch = -0.5 + eased.y * 0.3;
      const roll = -0.3;
      const [cs, ss] = [Math.cos(spin), Math.sin(spin)];
      const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
      const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
      const scale = Math.min(width, height) * 0.34;

      for (const p of points) {
        const x1 = p.x * cs - p.z * ss;
        const z1 = p.x * ss + p.z * cs;
        const y2 = p.y * cp - z1 * sp;
        const z2 = p.y * sp + z1 * cp;
        const x3 = x1 * cr - y2 * sr;
        const y3 = x1 * sr + y2 * cr;
        const depth = 3.2 / (3.2 + z2);
        const size = p.size * depth * depth;
        ctx.globalAlpha = Math.max(0.08, Math.min(1, 0.55 - z2 * 0.42));
        ctx.drawImage(
          sprite,
          width / 2 + x3 * scale * depth - size / 2,
          height / 2 + y3 * scale * depth - size / 2,
          size,
          size,
        );
      }
    };

    const loop = (time: number) => {
      draw(time);
      frame = requestAnimationFrame(loop);
    };
    const play = () => {
      cancelAnimationFrame(frame);
      if (still) draw(9000);
      else if (visible) frame = requestAnimationFrame(loop);
    };

    const resizer = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (still) draw(9000);
    });
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      play();
    });
    const onPointer = (e: PointerEvent) => {
      pointer.x = e.clientX / window.innerWidth - 0.5;
      pointer.y = e.clientY / window.innerHeight - 0.5;
    };

    resizer.observe(canvas);
    watcher.observe(canvas);
    if (!still) window.addEventListener('pointermove', onPointer, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      watcher.disconnect();
      window.removeEventListener('pointermove', onPointer);
    };
  }, [shape, count, still]);

  return <canvas ref={ref} aria-hidden className={cn('pointer-events-none', className)} />;
}

/* ==========================================================================
 * SHARED PIECES
 * ========================================================================== */

/** The bandhani dot cluster, used as the brand mark across sections. */
function Motif({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className={className}>
      <circle cx="10" cy="2.5" r="1.7" />
      <circle cx="2.5" cy="10" r="1.7" />
      <circle cx="10" cy="10" r="3" />
      <circle cx="17.5" cy="10" r="1.7" />
      <circle cx="10" cy="17.5" r="1.7" />
    </svg>
  );
}

function Ornament({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('flex items-center gap-4 text-[#B98F42]', className)}>
      <span className="h-px flex-1 bg-[linear-gradient(90deg,transparent,#C8A15A)]" />
      <Motif className="size-4" />
      <span className="h-px flex-1 bg-[linear-gradient(90deg,#C8A15A,transparent)]" />
    </div>
  );
}

function Kicker({
  children,
  dark,
  center,
}: {
  children: ReactNode;
  dark?: boolean;
  center?: boolean;
}) {
  return (
    <p
      className={cn(
        'mb-5 flex items-center gap-3 text-[15px] font-medium tracking-[0.06em]',
        center && 'justify-center',
        dark ? 'text-[#E3C27C]' : 'text-[#85601F]',
      )}
    >
      <Motif className="size-3.5 shrink-0" />
      <span>{children}</span>
      {center && <Motif className="size-3.5 shrink-0" />}
    </p>
  );
}

function Title({
  id,
  title,
  accent,
  dark,
  stacked,
  upright,
  size = 'text-[length:clamp(2.75rem,6.2vw,5.5rem)]',
}: {
  id?: string;
  title?: string | null;
  accent?: string | null;
  dark?: boolean;
  stacked?: boolean;
  upright?: boolean;
  size?: string;
}) {
  return (
    <h2
      id={id}
      className={cn(
        display.className,
        size,
        'leading-[1.04] font-medium tracking-[-0.025em] text-balance',
        dark ? 'text-[#FFF6E4]' : 'text-[#240A10]',
      )}
    >
      {title}{' '}
      {accent && (
        <>
          {stacked && <br />}
          <span
            className={cn(
              'inline-block pr-[0.12em] pb-[0.08em] font-normal',
              !upright && 'italic',
              dark ? FOIL_GOLD : FOIL_WINE,
            )}
          >
            {accent}
          </span>
        </>
      )}
    </h2>
  );
}

function GoldButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        'group relative inline-flex min-h-14 items-center gap-5 overflow-hidden rounded-full bg-[linear-gradient(100deg,#D2AA5C,#F9E8B6_46%,#CBA253)] py-2 pr-2 pl-8 text-[16px] font-semibold text-[#2A0710] shadow-[0_20px_44px_-18px_rgb(224_184_104/0.75)] transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none',
        FOCUS,
      )}
    >
      <span
        aria-hidden
        className="absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/60 blur-md transition-[left] duration-700 group-hover:left-[125%] motion-reduce:hidden"
      />
      <span className="relative">{children}</span>
      <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-[#2A0710] text-[#F9E8B6]">
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

function LineButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        'group inline-flex min-h-14 w-fit items-center gap-5 rounded-full border border-[#5C0F22]/25 py-2 pr-2 pl-7 text-[15px] font-medium text-[#3A0914] transition-colors duration-300 hover:border-[#5C0F22] hover:bg-[#5C0F22] hover:text-[#FFF6E4]',
        FOCUS,
      )}
    >
      {children}
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#5C0F22] text-[#F9E8B6] transition-colors group-hover:bg-[#F9E8B6] group-hover:text-[#3A0914]">
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

function RoundButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        'grid size-13 shrink-0 cursor-pointer place-items-center rounded-full border border-[#E3C27C]/45 text-[#F3DDA6] transition-colors duration-300 hover:bg-[#F3DDA6] hover:text-[#2A0710]',
        FOCUS,
      )}
    >
      {children}
    </button>
  );
}

/** Heading used by other pages. Same props as before, new look. */
export function CenteredHeading({
  eyebrow,
  title,
  accent,
  subtitle,
  href,
  hrefLabel = 'View All',
  tone = 'ink',
  align = 'center',
  upright = false,
  className,
}: {
  eyebrow?: string | null;
  title?: string | null;
  accent?: string | null;
  subtitle?: string | null;
  href?: string;
  hrefLabel?: string;
  tone?: 'ink' | 'paper';
  align?: 'center' | 'left';
  upright?: boolean;
  className?: string;
}) {
  const dark = tone === 'paper';
  return (
    <div
      className={cn(
        sans.className,
        'relative mb-10 flex flex-col md:mb-14',
        align === 'center' ? 'items-center text-center' : 'items-start text-left',
        className,
      )}
    >
      {eyebrow && (
        <Kicker dark={dark} center={align === 'center'}>
          {eyebrow}
        </Kicker>
      )}
      <Title
        title={title}
        accent={accent}
        dark={dark}
        upright={upright}
        stacked={align === 'left'}
        size="text-[length:clamp(2.4rem,4.8vw,4rem)]"
      />
      {subtitle && (
        <p
          className={cn(
            'mt-4 max-w-xl text-[17px] leading-relaxed',
            dark ? 'text-[#FFF6E4]/75' : 'text-[#6A5552]',
          )}
        >
          {subtitle}
        </p>
      )}
      {href && (
        <Link
          href={href}
          className={cn(
            'group mt-5 inline-flex items-center gap-2 border-b border-[#C8A15A] pb-1 text-[15px] font-medium md:absolute md:right-0 md:bottom-1 md:mt-0',
            dark ? 'text-[#F3DDA6]' : 'text-[#5C0F22]',
            FOCUS,
          )}
        >
          {hrefLabel}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

/* ==========================================================================
 * 1. CATEGORIES: a 3D gallery of arches the visitor can turn
 * ========================================================================== */

/** Shortest signed distance from the front card, so the gallery loops. */
function ringOffset(index: number, active: number, total: number) {
  let offset = index - active;
  if (offset > total / 2) offset -= total;
  if (offset < -total / 2) offset += total;
  return offset;
}

export function CategoriesSection({ section }: { section: Section<'categories'> }) {
  const categories = section.categories;
  const total = categories.length;

  const [active, setActive] = useState(0);
  const [takenOver, setTakenOver] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [stageRef, onScreen, opened] = useInView<HTMLDivElement>(0.3);
  const still = useReducedMotion();

  const step = useCallback(
    (direction: 1 | -1) => {
      setTakenOver(true);
      setActive((current) => (current + direction + total) % total);
    },
    [total],
  );
  const swipe = useSwipe(step);

  // Turns by itself until the visitor takes over.
  useEffect(() => {
    if (still || takenOver || hovering || !onScreen || total < 2) return;
    const timer = window.setInterval(() => setActive((c) => (c + 1) % total), 4200);
    return () => window.clearInterval(timer);
  }, [still, takenOver, hovering, onScreen, total]);

  if (total === 0) return null;
  const current = active % total;

  return (
    <section
      className={cn(
        sans.className,
        'relative isolate overflow-clip bg-[#220710] py-20 text-[#FFF6E4] md:py-28',
      )}
      aria-labelledby="shop-by-category"
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-30 bg-[radial-gradient(ellipse_75%_60%_at_50%_62%,#7A1730_0%,#3D0A18_48%,#220710_100%)]"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-20 opacity-[0.09] [mask-image:radial-gradient(ellipse_at_50%_0%,#000_0%,transparent_65%)]"
        style={{ backgroundImage: JALI }}
      />
      <GoldDust shape="drift" count={130} className="absolute inset-0 -z-10 size-full" />

      <div className="container-page">
        <header className="mx-auto max-w-3xl text-center">
          {section.eyebrow && (
            <Kicker dark center>
              {section.eyebrow}
            </Kicker>
          )}
          <Title
            id="shop-by-category"
            title={section.title}
            accent={section.accent}
            dark
            size="text-[length:clamp(3rem,7.4vw,6.5rem)]"
          />
          {section.subtitle && (
            <p className="mx-auto mt-5 max-w-lg text-[17px] leading-relaxed text-[#FFF6E4]/70">
              {section.subtitle}
            </p>
          )}
        </header>
      </div>

      <div
        ref={stageRef}
        {...swipe}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHovering(true)}
        onPointerLeave={() => setHovering(false)}
        role="group"
        aria-roledescription="carousel"
        aria-label="Categories"
        className="relative mx-auto mt-14 h-[calc(var(--card)*1.46+96px)] touch-pan-y select-none [--card:min(64vw,270px)] [--step:60%] [perspective-origin:50%_58%] [perspective:1500px] sm:[--card:290px] sm:[--step:76%] lg:mt-16 lg:[--card:340px] lg:[--step:86%]"
      >
        {/* Great arches behind the gallery */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-[-56px] bottom-24 [mask-image:linear-gradient(#000_55%,transparent_96%)]"
        >
          {[1.55, 2.1, 2.7].map((scale, i) => (
            <span
              key={scale}
              className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-t-full border border-b-0 border-[#E3C27C]"
              style={{
                width: `calc(var(--card) * ${scale})`,
                height: `calc(var(--card) * ${scale * 0.92})`,
                opacity: 0.24 - i * 0.07,
              }}
            />
          ))}
        </div>

        {/* The list itself ignores the pointer, or in 3D it would cover the cards set further back. */}
        <ul className="pointer-events-none relative h-full [transform-style:preserve-3d]">
          {categories.map((category, i) => {
            const offset = ringOffset(i, current, total);
            const distance = Math.abs(offset);
            const front = offset === 0;
            const hidden = distance > 2;

            return (
              <li
                key={category.id}
                className={cn(
                  'absolute top-0 left-1/2 -ml-[calc(var(--card)/2)] w-[var(--card)] transition-[transform,opacity] duration-[1000ms] motion-reduce:transition-none',
                  EASE,
                )}
                style={{
                  transform: opened
                    ? `translateX(calc(${offset} * var(--step))) translateZ(${-distance * 210}px) rotateY(${offset * -24}deg)`
                    : `translateX(calc(${offset} * 4%)) translateZ(${-distance * 120}px) rotateY(0deg)`,
                  opacity: hidden ? 0 : 1,
                  zIndex: 20 - Math.round(distance),
                  pointerEvents: hidden ? 'none' : 'auto',
                }}
              >
                <Link
                  href={`/categories/${category.slug}`}
                  draggable={false}
                  aria-current={front ? 'true' : undefined}
                  onFocus={(e) => {
                    if (!e.currentTarget.matches(':focus-visible')) return;
                    setTakenOver(true);
                    setActive(i);
                  }}
                  onClick={(e) => {
                    if (front || e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    setTakenOver(true);
                    setActive(i);
                  }}
                  className={cn(
                    'group relative block aspect-[1/1.46] rounded-t-full border p-[7px] transition-colors duration-700 [-webkit-box-reflect:below_8px_linear-gradient(transparent_84%,rgb(0_0_0/0.22))]',
                    front ? 'border-[#F3DDA6]' : 'border-[#E3C27C]/35',
                    FOCUS,
                  )}
                >
                  <span className="relative block size-full overflow-hidden rounded-t-full bg-[linear-gradient(160deg,#8A2038,#2A0710)]">
                    {category.image ? (
                      <Image
                        src={category.image.url}
                        alt={category.image.alt}
                        fill
                        draggable={false}
                        sizes="(min-width: 1024px) 340px, (min-width: 640px) 290px, 64vw"
                        className="object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.07] motion-reduce:transition-none"
                      />
                    ) : (
                      <span
                        aria-hidden
                        className={cn(
                          display.className,
                          'absolute inset-x-0 top-0 grid h-3/5 place-items-center text-8xl text-[#E3C27C]/40 italic',
                        )}
                      >
                        {category.name.charAt(0)}
                      </span>
                    )}
                    <span
                      aria-hidden
                      className="absolute inset-0 bg-[linear-gradient(0deg,rgb(24_3_10/0.92)_0%,rgb(24_3_10/0.45)_28%,transparent_55%)]"
                    />
                    <span
                      aria-hidden
                      className={cn(
                        'absolute inset-0 bg-[#1A040B] transition-opacity duration-700',
                        front ? 'opacity-0' : 'opacity-55 group-hover:opacity-35',
                      )}
                    />
                    <span
                      className={cn(
                        'absolute inset-x-0 bottom-0 flex flex-col items-center px-5 pb-7 text-center transition-opacity duration-500',
                        !front && 'max-sm:opacity-0',
                      )}
                    >
                      <span
                        className={cn(
                          display.className,
                          'text-[length:calc(var(--card)*0.1)] leading-[1.15] font-medium text-balance text-[#FFF6E4]',
                        )}
                      >
                        {category.name}
                      </span>
                      <span
                        aria-hidden
                        className={cn(
                          'mt-4 inline-flex items-center gap-2 rounded-full bg-[#F7E3AC] px-5 py-2 text-[14px] font-semibold text-[#2A0710] transition-all duration-500',
                          front ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
                        )}
                      >
                        Explore <ArrowRight className="size-4" />
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {total > 1 && (
        <div className="container-page relative mt-6 flex items-center justify-center gap-5">
          <RoundButton label="Previous category" onClick={() => step(-1)}>
            <ArrowLeft className="size-5" strokeWidth={1.5} />
          </RoundButton>
          <div className="flex max-w-[55vw] flex-wrap items-center justify-center">
            {categories.map((category, i) => (
              <button
                key={category.id}
                type="button"
                aria-label={`Show ${category.name}`}
                aria-pressed={i === current}
                onClick={() => {
                  setTakenOver(true);
                  setActive(i);
                }}
                className={cn('grid h-8 cursor-pointer place-items-center px-1.5', FOCUS)}
              >
                <span
                  className={cn(
                    'block h-1.5 rounded-full transition-all duration-500',
                    i === current ? 'w-8 bg-[#F3DDA6]' : 'w-1.5 bg-[#F3DDA6]/35',
                  )}
                />
              </button>
            ))}
          </div>
          <RoundButton label="Next category" onClick={() => step(1)}>
            <ArrowRight className="size-5" strokeWidth={1.5} />
          </RoundButton>
        </div>
      )}
    </section>
  );
}

/* ==========================================================================
 * 2. PRODUCTS: a calm, bright showroom so the products lead
 * ========================================================================== */

const PRODUCT_GROUND = {
  featured: 'bg-[linear-gradient(180deg,#FFFCF8_0%,#F9F2EA_100%)]',
  best_sellers: 'bg-[linear-gradient(180deg,#FBF0EC_0%,#F6E6E0_100%)]',
  all_products: 'bg-[linear-gradient(180deg,#F9F2EA_0%,#FFFCF8_100%)]',
} as const;

export function ProductsSection({
  section,
  href,
}: {
  section: Section<'featured' | 'best_sellers' | 'all_products'>;
  href: string;
}) {
  const headingId = `${section.key}-title`;
  return (
    <section
      className={cn(
        sans.className,
        PRODUCT_GROUND[section.key],
        'relative isolate overflow-hidden py-20 md:py-28',
      )}
      aria-labelledby={headingId}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {[0, 34, 68].map((inset) => (
          <span
            key={inset}
            className="absolute rounded-t-full border border-b-0 border-[#C8A15A]/20"
            style={{ top: 48 + inset, right: -150 + inset, width: 520 - inset * 2, height: 420 }}
          />
        ))}
      </div>

      <div className="container-page">
        <header className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            {section.eyebrow && <Kicker>{section.eyebrow}</Kicker>}
            <Title id={headingId} title={section.title} accent={section.accent} />
            {section.subtitle && (
              <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-[#6A5552]">
                {section.subtitle}
              </p>
            )}
          </div>
          <LineButton href={href}>View all products</LineButton>
        </header>

        <Ornament className="my-12 md:my-14" />

        <ProductGrid products={section.products} variant="simple" />
      </div>
    </section>
  );
}

/* ==========================================================================
 * 3. STORY: step through layered arches, inspired by Gujarat's stepwells
 * ========================================================================== */

const STORY_ARCHES = [
  { place: '-inset-[9%]', depth: -90, tone: 'border-[#E3C27C]/20' },
  { place: '-inset-[3%]', depth: 45, tone: 'border-[#E3C27C]/45' },
  { place: 'inset-[2.5%]', depth: 90, tone: 'border-[#F3DDA6]/80' },
];

export function StorySection({
  description,
  image,
}: {
  description: string;
  image: { url: string; alt: string };
}) {
  const [ref, , opened] = useInView<HTMLDivElement>(0.25);
  const sealPath = useId();

  return (
    <section
      className={cn(
        sans.className,
        'relative isolate overflow-hidden bg-[#052A26] py-24 text-[#F8F1E2] md:py-36',
      )}
      aria-labelledby="our-story"
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_60%_70%_at_28%_48%,#12564A_0%,#052A26_70%)]"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-[0.1] [mask-image:linear-gradient(90deg,transparent_30%,#000)]"
        style={{ backgroundImage: BANDHANI }}
      />

      <div className="container-page grid items-center gap-20 lg:grid-cols-2 lg:gap-24">
        <div ref={ref} {...tilt(22)} className="px-[7%] py-6 [perspective:1300px]">
          <div
            className={cn(
              'relative mx-auto aspect-[4/5.2] w-full max-w-[440px] [transform:rotateX(var(--rx,3deg))_rotateY(var(--ry,9deg))] [transform-style:preserve-3d] transition-transform duration-500 ease-out motion-reduce:[transform:none]',
            )}
          >
            <div className="absolute inset-[9%] [transform:translateZ(0)] overflow-hidden rounded-t-full bg-[#0E4A40] shadow-[0_60px_90px_-30px_rgb(0_0_0/0.75)]">
              <Image
                src={image.url}
                alt={image.alt}
                fill
                sizes="(min-width: 1024px) 400px, 80vw"
                className="object-cover object-[74%_center]"
              />
              <span
                aria-hidden
                className="absolute inset-0 bg-[linear-gradient(0deg,rgb(3_25_22/0.5),transparent_45%)]"
              />
            </div>

            {STORY_ARCHES.map((arch) => (
              <span
                key={arch.depth}
                aria-hidden
                className={cn(
                  'pointer-events-none absolute rounded-t-full border transition-transform duration-[1600ms] motion-reduce:transition-none',
                  EASE,
                  arch.place,
                  arch.tone,
                )}
                style={{ transform: `translateZ(${opened ? arch.depth : 0}px)` }}
              />
            ))}

            <div
              role="img"
              aria-label="Made in Himmatnagar, Gujarat"
              className={cn(
                'absolute -bottom-[3%] -left-[6%] size-24 [transform:translateZ(140px)] rounded-full p-[3px] shadow-[0_24px_40px_-12px_rgb(0_0_0/0.65)] sm:size-32 md:size-40',
                BRASS_RING,
              )}
            >
              <div className="relative grid size-full place-items-center rounded-full bg-[#4B0C1C]">
                <svg
                  aria-hidden
                  viewBox="0 0 120 120"
                  className="absolute inset-0 size-full animate-spin [animation-duration:28s] motion-reduce:animate-none"
                >
                  <defs>
                    <path id={sealPath} d="M60 60m-45 0a45 45 0 1 1 90 0a45 45 0 1 1-90 0" />
                  </defs>
                  <text fill="#F6E2AC" fontSize="12.5" fontWeight="500">
                    <textPath href={`#${sealPath}`} textLength="276" lengthAdjust="spacing">
                      Made in Himmatnagar ✦ Gujarat ✦
                    </textPath>
                  </text>
                </svg>
                <Motif className="size-8 text-[#E9CB84]" />
              </div>
            </div>
          </div>
        </div>

        <div className="text-center lg:text-left">
          <div className="flex justify-center lg:justify-start">
            <Kicker dark>Our story</Kicker>
          </div>
          <Title
            id="our-story"
            title="A legacy of taste from"
            accent="Gujarat"
            dark
            size="text-[length:clamp(3rem,6vw,5.6rem)]"
          />
          <Ornament className="mx-auto my-9 max-w-xs lg:mx-0" />
          <p className="mx-auto max-w-lg text-[18px] leading-[1.85] text-[#F8F1E2]/80 lg:mx-0">
            {description}
          </p>
          <div className="mt-11">
            <GoldButton href="/about">Read our story</GoldButton>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
 * 4. WHY CHOOSE US: four brass medallions that turn to face you
 * ========================================================================== */

export function WhyChooseUsSection({ section }: { section: Section<'why_choose_us'> }) {
  const items = section.items.slice(0, 4);
  const [ref, , seen] = useInView<HTMLUListElement>(0.35);

  return (
    <section
      className={cn(sans.className, 'relative bg-[#F1E4CC] py-16 md:py-24')}
      aria-label={section.title ?? 'Why choose us'}
    >
      <div className="container-page">
        {section.title && (
          <h2
            className={cn(
              display.className,
              'mb-12 text-center text-[length:clamp(2rem,3.6vw,3rem)] leading-tight font-medium text-balance text-[#2D0A13] md:mb-16',
            )}
          >
            {section.title}
          </h2>
        )}
        <ul
          ref={ref}
          className="grid grid-cols-2 gap-y-12 lg:grid-cols-[repeat(var(--promises),minmax(0,1fr))]"
          style={{ '--promises': items.length } as CSSProperties}
        >
          {items.map((item, i) => {
            const Icon = ICONS[item.icon] ?? Leaf;
            return (
              <li
                key={item.title}
                className={cn(
                  'group flex flex-col items-center px-3 text-center [perspective:900px]',
                  i > 0 && 'lg:border-l lg:border-[#9A7434]/30',
                  i % 2 === 1 && 'max-lg:border-l max-lg:border-[#9A7434]/30',
                )}
              >
                <span
                  className={cn(
                    'block [transform-style:preserve-3d] transition-transform duration-[1400ms] motion-reduce:transition-none',
                    EASE,
                  )}
                  style={{
                    transform: seen ? 'rotateY(0deg)' : 'rotateY(-180deg)',
                    transitionDelay: `${i * 140}ms`,
                  }}
                >
                  <span
                    className={cn(
                      'block size-28 rounded-full p-1 shadow-[0_26px_32px_-18px_rgb(60_30_5/0.55)] transition-transform duration-[1100ms] group-hover:[transform:rotateY(360deg)] motion-reduce:transition-none md:size-32',
                      EASE,
                      BRASS_RING,
                    )}
                  >
                    <span className="relative grid size-full place-items-center rounded-full bg-[radial-gradient(circle_at_32%_24%,#8E2641,#3A0714_72%)]">
                      <span
                        aria-hidden
                        className="absolute inset-2 rounded-full border-2 border-dotted border-[#E3C27C]/55"
                      />
                      <Icon className="size-11 text-[#F6E2AC]" strokeWidth={1.1} aria-hidden />
                    </span>
                  </span>
                </span>
                <span
                  className={cn(
                    display.className,
                    'mt-7 max-w-[13rem] text-[19px] leading-snug font-medium text-[#2D0A13] md:text-[22px]',
                  )}
                >
                  {item.title}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ==========================================================================
 * 5. HOW IT WORKS: a gallery of steps joined by a golden thread
 * ========================================================================== */

/** A smooth wave through the number seals, matching the staggered columns. */
function threadPath(count: number) {
  const point = (i: number) => ({ x: ((i + 0.5) * 1000) / count, y: i % 2 ? 100 : 0 });
  let path = `M ${point(0).x} ${point(0).y}`;
  for (let i = 1; i < count; i++) {
    const from = point(i - 1);
    const to = point(i);
    const middle = (from.x + to.x) / 2;
    path += ` C ${middle} ${from.y}, ${middle} ${to.y}, ${to.x} ${to.y}`;
  }
  return path;
}

export function HowItWorksSection({ section }: { section: Section<'how_it_works'> }) {
  const heading = splitAccent(section.title, section.accent);
  const count = section.items.length;
  const [ref, , seen] = useInView<HTMLDivElement>(0.2);

  return (
    <section
      className={cn(sans.className, 'relative isolate overflow-hidden bg-[#FDF9F3] py-20 md:py-32')}
      aria-labelledby="how-it-works-title"
    >
      {/* Silk folds in two corners, kept faint so the ground stays calm. */}
      {['-top-10 -left-24', '-right-24 -bottom-16 rotate-180'].map((place) => (
        <div
          key={place}
          aria-hidden
          className={cn(
            'absolute -z-10 h-[460px] w-[720px] opacity-45 [mask-image:radial-gradient(ellipse_at_top_left,#000_15%,transparent_68%)]',
            place,
          )}
        >
          <Image
            src="/images/process/silk.jpg"
            alt=""
            fill
            sizes="720px"
            className="object-cover"
          />
        </div>
      ))}

      <div className="container-page">
        <header className="grid gap-8 lg:grid-cols-[2fr_1fr] lg:items-end lg:gap-16">
          <div>
            <Kicker>{section.eyebrow || 'The process'}</Kicker>
            <Title
              id="how-it-works-title"
              // Non-breaking hyphen keeps "5-Step" on one line.
              title={heading.title.replace(/-/g, '‑')}
              accent={heading.accent}
              stacked
              size="text-[length:clamp(3rem,7vw,6.2rem)]"
            />
          </div>
          <div className="lg:pb-3">
            <p className="mb-8 max-w-md text-[18px] leading-relaxed text-[#6A5552]">
              {section.subtitle || 'From browsing to your doorstep, ordering takes just a few steps.'}
            </p>
            <LineButton href="/products">Browse products</LineButton>
          </div>
        </header>

        <div ref={ref} className="relative mt-16 md:mt-24">
          {/* Phone: a vertical thread */}
          <span
            aria-hidden
            className="absolute top-12 bottom-12 left-[56px] w-px bg-[#C8A15A]/60 sm:hidden"
          />
          {/* Desktop: a wave that draws itself */}
          {count > 1 && (
            <div
              aria-hidden
              className="absolute inset-x-0 top-[272px] hidden h-14 transition-[clip-path] duration-[2200ms] ease-in-out motion-reduce:transition-none lg:block"
              style={{
                clipPath: seen ? 'inset(-8px 0% -8px 0)' : 'inset(-8px 100% -8px 0)',
              }}
            >
              <svg
                viewBox="0 0 1000 100"
                preserveAspectRatio="none"
                className="size-full overflow-visible"
              >
                <path
                  d={threadPath(count)}
                  fill="none"
                  stroke="#B98F42"
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </div>
          )}

          <ol
            className="relative grid gap-y-12 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-16 md:grid-cols-3 lg:grid-cols-[repeat(var(--steps),minmax(0,1fr))]"
            style={{ '--steps': count } as CSSProperties}
          >
            {section.items.map((item, i) => {
              const photo = PROCESS_PHOTOS[item.icon];
              const Icon = ICONS[item.icon] ?? Leaf;
              return (
                <li
                  key={item.title}
                  className="group flex items-center gap-6 text-left sm:flex-col sm:gap-0 sm:text-center lg:even:pt-14"
                >
                  <div
                    {...tilt(26)}
                    className="relative w-28 shrink-0 [perspective:700px] sm:w-full sm:max-w-[200px]"
                  >
                    <div className="relative [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] [transform-style:preserve-3d] transition-transform duration-300 ease-out motion-reduce:[transform:none]">
                      <span className="block rounded-t-full border border-[#C8A15A]/70 bg-[#FDF9F3] p-1.5 shadow-[0_34px_44px_-30px_rgb(70_20_30/0.6)]">
                        <span className="relative isolate block h-36 overflow-hidden rounded-t-full bg-[#EFE3D0] sm:h-[258px]">
                          {photo ? (
                            <Image
                              src={photo.src}
                              alt=""
                              fill
                              sizes="(min-width: 640px) 200px, 112px"
                              className={cn(
                                'object-cover transition-transform duration-700 ease-out group-hover:scale-[1.08] motion-reduce:transition-none',
                                photo.position,
                                !photo.natural && 'mix-blend-multiply',
                              )}
                            />
                          ) : (
                            <Icon
                              aria-hidden
                              className="absolute inset-0 m-auto size-12 text-[#8C6A2F]"
                              strokeWidth={1.1}
                            />
                          )}
                        </span>
                      </span>
                      <span
                        aria-hidden
                        className={cn(
                          'absolute bottom-0 left-1/2 block size-12 -translate-x-1/2 translate-y-1/2 [transform:translateZ(45px)] rounded-full p-[2px] shadow-[0_10px_18px_-8px_rgb(60_20_10/0.6)]',
                          BRASS_RING,
                        )}
                      >
                        <span
                          className={cn(
                            display.className,
                            'grid size-full place-items-center rounded-full bg-[#4B0C1C] text-[20px] text-[#F9E8B6]',
                          )}
                        >
                          {i + 1}
                        </span>
                      </span>
                    </div>
                  </div>
                  <div className="sm:mt-12">
                    <h3
                      className={cn(
                        display.className,
                        'text-[24px] leading-tight font-medium text-balance text-[#2D0A13] lg:text-[26px]',
                      )}
                    >
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="mt-3 max-w-[15rem] text-[15.5px] leading-relaxed text-[#6A5552] sm:mx-auto">
                        {item.description}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
 * 6. REVIEWS: a 3D deck of letters from customers
 * ========================================================================== */

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-1" role="img" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          aria-hidden
          className={cn(
            'size-5',
            i < Math.round(rating)
              ? 'fill-[#BD9142] text-[#BD9142]'
              : 'fill-transparent text-[#CDBB9C]',
          )}
          strokeWidth={1.4}
        />
      ))}
    </div>
  );
}

export function ReviewsSection({ section }: { section: Section<'reviews'> }) {
  const reviews = section.reviews;
  const total = reviews.length;

  const [active, setActive] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const still = useReducedMotion();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const current = total ? active % total : 0;

  const show = (next: number) => {
    if (next === current) return;
    window.clearTimeout(timer.current);
    setLeaving(still ? null : current);
    setActive(next);
    timer.current = window.setTimeout(() => setLeaving(null), 420);
  };
  const step = (direction: 1 | -1) => {
    if (total > 1) show((current + direction + total) % total);
  };
  const swipe = useSwipe(step);

  if (total === 0) return null;

  return (
    <section
      className={cn(
        sans.className,
        'relative isolate overflow-hidden bg-[#220710] py-20 text-[#FFF6E4] md:py-32',
      )}
      aria-labelledby="reviews-title"
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_65%_75%_at_75%_50%,#6C142B_0%,#220710_72%)]"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-[0.08] [mask-image:linear-gradient(270deg,transparent_35%,#000)]"
        style={{ backgroundImage: JALI }}
      />

      <div className="container-page grid items-center gap-6 lg:grid-cols-[5fr_7fr] lg:gap-20">
        <div className="min-w-0">
          {section.eyebrow && <Kicker dark>{section.eyebrow}</Kicker>}
          <Title
            id="reviews-title"
            title={section.title}
            accent={section.accent}
            dark
            size="text-[length:clamp(2.9rem,5.4vw,5rem)]"
          />
          {section.subtitle && (
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-[#FFF6E4]/70">
              {section.subtitle}
            </p>
          )}

          {total > 1 && (
            <>
              <div className="mt-10 flex items-center gap-4">
                <RoundButton label="Previous review" onClick={() => step(-1)}>
                  <ArrowLeft className="size-5" strokeWidth={1.5} />
                </RoundButton>
                <RoundButton label="Next review" onClick={() => step(1)}>
                  <ArrowRight className="size-5" strokeWidth={1.5} />
                </RoundButton>
                <p className="ml-2 text-[15px] text-[#FFF6E4]/60" aria-live="polite">
                  {current + 1} of {total}
                </p>
              </div>

              <ul className="mt-9 flex flex-wrap gap-2.5">
                {reviews.map((review, i) => (
                  <li key={`${review.name}-${i}`}>
                    <button
                      type="button"
                      onClick={() => show(i)}
                      aria-pressed={i === current}
                      className={cn(
                        'cursor-pointer rounded-full border px-4 py-2 text-[14px] transition-colors duration-300',
                        i === current
                          ? 'border-[#F3DDA6] bg-[#F3DDA6] font-semibold text-[#2A0710]'
                          : 'border-[#E3C27C]/30 text-[#FFF6E4]/75 hover:border-[#E3C27C] hover:text-[#FFF6E4]',
                        FOCUS,
                      )}
                    >
                      {review.name}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div {...swipe} className="grid min-w-0 touch-pan-y pt-16 [perspective:1400px] lg:pt-20">
          {reviews.map((review, i) => {
            const depth = (i - current + total) % total;
            const isFront = depth === 0;
            const isLeaving = leaving === i && !isFront;
            const long = review.review.length > 190;

            return (
              <figure
                key={`${review.name}-${i}`}
                aria-hidden={!isFront}
                className={cn(
                  'relative flex min-h-[420px] min-w-0 flex-col justify-between rounded-[6px] bg-[linear-gradient(155deg,#FFFDF8,#F5E9D6)] p-8 text-[#2D0A13] shadow-[0_50px_70px_-35px_rgb(0_0_0/0.8)] transition-[transform,opacity] duration-700 [grid-area:1/1] motion-reduce:transition-none md:min-h-[480px] md:p-14',
                  EASE,
                  !isFront && 'pointer-events-none',
                )}
                style={{
                  transform: isLeaving
                    ? 'translateX(-38%) translateZ(40px) rotateZ(-9deg) rotateY(18deg)'
                    : `translateY(${-depth * 36}px) translateZ(${-depth * 90}px) rotateZ(${isFront ? 0 : depth % 2 ? 2 : -2}deg)`,
                  opacity: isLeaving || depth > 2 ? 0 : 1,
                  zIndex: isLeaving ? total + 1 : total - depth,
                }}
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-3 rounded-[3px] border border-[#C8A15A]/55"
                />
                {/* Shade for the cards waiting behind */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 z-10 rounded-[6px] bg-[#8A6226] transition-opacity duration-700"
                  style={{ opacity: isFront || isLeaving ? 0 : Math.min(0.2 + depth * 0.22, 0.75) }}
                />

                <div className="relative">
                  <span
                    aria-hidden
                    className={cn(
                      display.className,
                      FOIL_WINE,
                      'block h-16 text-[120px] leading-none md:h-20 md:text-[150px]',
                    )}
                  >
                    “
                  </span>
                  <blockquote
                    className={cn(
                      display.className,
                      'mt-3 break-words',
                      long
                        ? 'text-[20px] leading-[1.6] md:text-[25px]'
                        : 'text-[27px] leading-[1.42] md:text-[38px]',
                    )}
                  >
                    {review.review}
                  </blockquote>
                </div>

                <figcaption className="relative mt-10 flex flex-wrap items-center justify-between gap-5 border-t border-[#C8A15A]/45 pt-7">
                  <span className="flex min-w-0 items-center gap-4">
                    <span
                      aria-hidden
                      className={cn('block size-14 shrink-0 rounded-full p-[2px]', BRASS_RING)}
                    >
                      <span
                        className={cn(
                          display.className,
                          'grid size-full place-items-center rounded-full bg-[#4B0C1C] text-2xl text-[#F9E8B6]',
                        )}
                      >
                        {review.name.trim().charAt(0).toUpperCase()}
                      </span>
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[18px] font-semibold">
                        {review.name}
                      </span>
                      <span className="block text-[14px] text-[#7A625C]">Verified customer</span>
                    </span>
                  </span>
                  <Stars rating={review.rating} />
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
 * 7. CALL TO ACTION: campaign photography inside a turning halo of gold
 * ========================================================================== */

export function CtaSection({ section }: { section: Section<'cta'> }) {
  const image = section.image?.url ?? '/images/hero/hero-3.jpg';

  return (
    <section
      className={cn(
        sans.className,
        'relative isolate flex min-h-[660px] items-center overflow-hidden bg-[#1B050C] text-[#FFF6E4] lg:min-h-[780px]',
      )}
      aria-labelledby="home-cta-title"
    >
      <Image src={image} alt="" fill sizes="100vw" className="-z-30 object-cover object-center" />
      <div
        aria-hidden
        className="absolute inset-0 -z-20 bg-[linear-gradient(90deg,rgb(27_5_12/0.97)_0%,rgb(34_7_16/0.86)_42%,rgb(34_7_16/0.4)_100%)] max-lg:bg-[linear-gradient(0deg,rgb(27_5_12/0.92),rgb(34_7_16/0.68))]"
      />
      <GoldDust
        shape="ring"
        count={1400}
        className="absolute top-1/2 -right-[35%] -z-10 h-full w-[130%] -translate-y-1/2 opacity-30 lg:-right-[14%] lg:w-[66%] lg:opacity-100"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-4 border border-[#E3C27C]/35 md:inset-7"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-6 border border-[#E3C27C]/15 md:inset-10"
      />

      <div className="container-page relative w-full py-28">
        <div className="mx-auto max-w-3xl text-center lg:mx-0 lg:px-6 lg:text-left">
          <div className="flex justify-center lg:justify-start">
            <Kicker dark>{section.eyebrow || 'A little something special'}</Kicker>
          </div>
          <Title
            id="home-cta-title"
            title={section.title}
            accent={section.accent}
            dark
            size="text-[length:clamp(3.2rem,8vw,7.2rem)]"
          />
          {section.subtitle && (
            <p className="mx-auto mt-8 max-w-md text-[18px] leading-relaxed text-[#FFF6E4]/80 lg:mx-0">
              {section.subtitle}
            </p>
          )}
          {section.ctaLabel && section.ctaHref && (
            <div className="mt-11">
              <GoldButton href={section.ctaHref}>{section.ctaLabel}</GoldButton>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}