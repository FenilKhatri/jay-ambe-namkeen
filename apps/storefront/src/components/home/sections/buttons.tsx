'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { FOCUS } from './theme';

export function GoldButton({ href, children }: { href: string; children: ReactNode }) {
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

export function LineButton({ href, children }: { href: string; children: ReactNode }) {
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

export function RoundButton({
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
