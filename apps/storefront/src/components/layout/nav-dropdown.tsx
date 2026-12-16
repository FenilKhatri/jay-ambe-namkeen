'use client';

import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function NavDropdown({
  label,
  active,
  children,
  overlay = false,
}: {
  label: string;
  active: boolean;
  children: ReactNode;
  overlay?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'flex items-center gap-1 py-2 transition-colors',
          overlay ? 'hover:text-paper' : 'hover:text-herb-deep',
          active && (overlay ? 'text-paper' : 'text-herb-deep'),
        )}
      >
        {label}{' '}
        <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} />
      </button>
      <div
        className={cn(
          'absolute top-full left-1/2 z-50 w-56 -translate-x-1/2 pt-2 transition-[opacity,transform] duration-200',
          open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0',
        )}
      >
        <div
          className="border-line bg-paper text-ink shadow-pop flex flex-col rounded-[14px] border p-2"
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export const dropLink =
  'rounded-[8px] px-3 py-2.5 text-[15px] text-ink-soft transition-colors hover:bg-cream hover:text-ink';
