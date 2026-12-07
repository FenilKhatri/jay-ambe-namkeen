import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Warm neutral used by the editorial homepage sections (matches "Shop by category"). */
export const EDITORIAL_BG = 'bg-[#F5F0E8]';

/** Small tracked label above an editorial heading. */
export function EditorialEyebrow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        'mb-5 text-[10.5px] font-semibold tracking-[0.32em] text-[#947B5E] uppercase',
        className,
      )}
    >
      {children}
    </p>
  );
}

/** Left-aligned serif heading with a muted italic accent and an optional element on the right. */
export function EditorialHeading({
  id,
  eyebrow,
  title,
  accent,
  subtitle,
  aside,
  className,
}: {
  id?: string;
  eyebrow?: string | null;
  title?: string | null;
  accent?: string | null;
  subtitle?: string | null;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        'mb-12 flex flex-col items-start justify-between gap-7 md:mb-16 md:flex-row md:items-end',
        className,
      )}
    >
      <div className="max-w-2xl">
        {eyebrow && <EditorialEyebrow>{eyebrow}</EditorialEyebrow>}
        <h2
          id={id}
          className="font-serif text-[2.5rem] leading-[1.08] tracking-[-0.04em] text-[#35291F] sm:text-5xl md:text-[3.6rem]"
        >
          {title} {accent && <em className="font-normal text-[#92775A]">{accent}</em>}
        </h2>
        {subtitle && (
          <p className="mt-5 max-w-md text-[15px] leading-7 text-[#817466]">{subtitle}</p>
        )}
      </div>
      {aside && <div className="shrink-0 pb-1">{aside}</div>}
    </header>
  );
}

/** Quiet text link with a hairline lead-in, for "view all" style actions. */
export function EditorialLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-3 text-[11px] font-semibold tracking-[0.22em] text-[#35291F] uppercase transition-colors hover:text-[#650D1B]"
    >
      <span
        aria-hidden
        className="h-px w-10 bg-[#B7A58C] transition-[width] duration-500 group-hover:w-14"
      />
      {children}
      <ArrowRight className="size-3.5 transition-transform duration-500 group-hover:translate-x-1" />
    </Link>
  );
}
