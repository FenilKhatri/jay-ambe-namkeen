import { cn } from '@/lib/cn';

/** "— Label —" kicker used above every About heading. */
export function Eyebrow({ children, tone = 'maroon', both = false, className }: { children: string; tone?: 'maroon' | 'gold'; both?: boolean; className?: string }) {
  const line = <span aria-hidden className={cn('h-px w-5', tone === 'gold' ? 'bg-gold' : 'bg-herb')} />;
  return (
    <p className={cn('flex items-center gap-2 text-[14px] font-medium', tone === 'gold' ? 'text-gold' : 'text-herb', className)}>
      {line}
      {children}
      {both && line}
    </p>
  );
}

/** Cream pill used on maroon backgrounds. */
export const CREAM_PILL =
  'inline-flex h-11 items-center gap-2 rounded-full bg-paper px-6 text-[14px] font-semibold text-herb-deep shadow-[0_10px_24px_-14px_rgb(0_0_0/0.6)] transition-colors hover:bg-gold-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold';
