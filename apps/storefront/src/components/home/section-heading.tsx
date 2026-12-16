import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Admin headings come as a title plus an "accent" phrase; the new design sets them as one line. */
export function joinTitle(
  title: string | null | undefined,
  accent: string | null | undefined,
): string {
  return [title, accent].filter(Boolean).join(' ').trim();
}

/** Left-aligned section heading with an optional supporting line and a link on the right. */
export function SectionHeading({
  id,
  title,
  subtitle,
  action,
  className,
  tone = 'ink',
}: {
  id?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: { href: string; label: string };
  className?: string;
  tone?: 'ink' | 'paper';
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-10',
        className,
      )}
    >
      <div className="max-w-2xl">
        <h2
          id={id}
          className={cn(
            'text-[clamp(2rem,3.8vw,3.1rem)]',
            tone === 'paper' ? 'text-paper' : 'text-ink',
          )}
        >
          {title}
        </h2>
        {subtitle && (
          <p
            className={cn(
              'mt-3 max-w-xl text-[17px] leading-relaxed',
              tone === 'paper' ? 'text-paper/75' : 'text-muted',
            )}
          >
            {subtitle}
          </p>
        )}
      </div>
      {action && (
        <Link
          href={action.href}
          className={cn(
            'shrink-0 text-[16px] font-semibold underline decoration-2 underline-offset-[6px] transition-colors',
            tone === 'paper'
              ? 'text-paper decoration-gold'
              : 'text-herb decoration-gold hover:text-herb-deep',
          )}
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
