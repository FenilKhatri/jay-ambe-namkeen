'use client';

import { useLabel } from '@/i18n/labels';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { FOCUS, FOIL_GOLD, FOIL_WINE, display, sans } from './theme';

/* ==========================================================================
 * SHARED PIECES
 * ========================================================================== */

/** The bandhani dot cluster, used as the brand mark across sections. */
export function Motif({ className }: { className?: string }) {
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

export function Ornament({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('flex items-center gap-4 text-[#B98F42]', className)}>
      <span className="h-px flex-1 bg-[linear-gradient(90deg,transparent,#C8A15A)]" />
      <Motif className="size-4" />
      <span className="h-px flex-1 bg-[linear-gradient(90deg,#C8A15A,transparent)]" />
    </div>
  );
}

export function Kicker({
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

export function Title({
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
  const L = useLabel();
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
          {L(hrefLabel)}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}
