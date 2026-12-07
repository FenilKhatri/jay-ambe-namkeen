import { ArrowUpRight, type Phone } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

/* =========================================================
   FOOTER REUSABLE COMPONENTS
========================================================= */

export function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="mb-7 font-serif text-[23px] text-[#F8F0E4]">{title}</h2>

      <div className="flex flex-col items-start gap-4">{children}</div>
    </div>
  );
}

export function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group/link inline-flex w-fit items-center gap-2 text-[13px] text-[#F7EFE2]/65 transition-all duration-300 hover:translate-x-1 hover:text-[#D9B77B] focus-visible:text-[#D9B77B]"
    >
      <span>{children}</span>

      <ArrowUpRight
        size={12}
        className="opacity-0 transition-opacity duration-300 group-hover/link:opacity-100"
      />
    </Link>
  );
}

export function ContactRow({
  href,
  Icon,
  label,
  value,
  external = false,
}: {
  href: string;
  Icon: typeof Phone;
  label: string;
  value: string;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      {...(external
        ? {
            target: '_blank',
            rel: 'noopener noreferrer',
          }
        : {})}
      className="group/contact flex w-full items-center gap-4 py-1"
    >
      <span className="flex size-10 shrink-0 items-center justify-center border border-[#D4B477]/30 text-[#D9B77B] transition-all duration-300 group-hover/contact:border-[#D9B77B] group-hover/contact:bg-[#D9B77B] group-hover/contact:text-[#45101B]">
        <Icon size={16} strokeWidth={1.5} />
      </span>

      <span className="min-w-0">
        <span className="mb-1 block text-[9px] tracking-[0.18em] text-[#D9B77B]/70 uppercase">
          {label}
        </span>

        <span className="block text-[13px] break-words text-[#F7EFE2]/85 transition-colors group-hover/contact:text-[#D9B77B]">
          {value}
        </span>
      </span>
    </a>
  );
}
