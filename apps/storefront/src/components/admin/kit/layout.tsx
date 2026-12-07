'use client';

import type { ReactNode } from 'react';
import type { Permission } from '@jan/shared';
import { cn } from '@/lib/cn';
import { useSession } from '@/providers/session-provider';

export function usePermission(p: Permission): boolean {
  const { user } = useSession();
  return Boolean(user?.permissions.includes(p));
}

export function Can({ permission, children }: { permission: Permission; children: ReactNode }) {
  return usePermission(permission) ? <>{children}</> : null;
}

export function PageHeader({ title, accent, description, actions }: { title: string; accent?: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
      <div>
        <h1 className="font-serif text-[1.85rem] leading-tight tracking-[-0.01em] text-herb-deep md:text-[2.25rem]">
          {title}
          {accent && ` ${accent}`}
        </h1>
        {description && <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Panel({ title, action, children, className, flush }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cn('rounded-xl border border-line bg-paper shadow-[0_1px_2px_rgb(63_10_20/0.04),0_12px_32px_-24px_rgb(63_10_20/0.25)]', className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="font-serif text-[1.1rem] text-herb-deep">{title}</h2>
          {action}
        </div>
      )}
      <div className={flush ? '' : 'p-5'}>{children}</div>
    </section>
  );
}

export function StatCard({ label, value, hint, icon, tone = 'herb' }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: 'herb' | 'gold' | 'terracotta' }) {
  const toneCls = { herb: 'bg-herb-soft text-herb', gold: 'bg-gold-soft text-gold-deep', terracotta: 'bg-terracotta-soft text-terracotta' }[tone];
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-line bg-paper p-5 shadow-[0_1px_2px_rgb(63_10_20/0.04)]">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-ink-soft">{label}</p>
        <p className="mt-2 font-serif text-[1.9rem] leading-none text-herb-deep tabular-nums">{value}</p>
        {hint && <p className="mt-2.5 text-[12.5px] text-muted">{hint}</p>}
      </div>
      {icon && <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', toneCls)}>{icon}</span>}
    </div>
  );
}

export function ErrorNote({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="rounded-xl bg-terracotta-soft px-4 py-3 text-[14px] text-danger">
      {message}
    </p>
  ) : null;
}
