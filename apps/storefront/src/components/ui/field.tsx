'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

const control =
  'w-full rounded-lg border border-line-strong/70 bg-paper px-3.5 text-[15px] text-ink placeholder:text-faint transition-[border-color,box-shadow] duration-200 hover:border-herb/50 focus:border-herb focus:outline-none focus:ring-2 focus:ring-gold/30 disabled:bg-cream disabled:text-muted aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/15';

interface FieldShellProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
  className?: string;
  children: (props: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }) => ReactNode;
}

/** Label + control + hint/error, wired up for screen readers. */
export function FieldShell({ label, error, hint, optional, className, children }: FieldShellProps) {
  const t = useTranslations('components.ui.field');
  const L = useLabel();
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="flex items-baseline justify-between text-[13px] font-medium text-ink-soft">
        {L(label)}
        {optional && <span className="text-xs font-normal text-faint">{t('optional')}</span>}
      </label>
      {children({ id, ...(error ? { 'aria-invalid': true as const } : {}), ...(describedBy ? { 'aria-describedby': describedBy } : {}) })}
      {error ? (
        <p id={`${id}-error`} role="alert" className="flex items-center gap-1.5 text-[13px] text-danger">
          <span aria-hidden>!</span>
          {L(error)}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[13px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type InputProps = ComponentProps<'input'> & { label: string; error?: string; hint?: ReactNode; optional?: boolean; wrapperClassName?: string };

export function Input({ label, error, hint, optional, wrapperClassName, className, ...rest }: InputProps) {
  return (
    <FieldShell label={label} error={error} hint={hint} optional={optional} className={wrapperClassName}>
      {(a11y) => <input {...a11y} className={cn(control, 'h-11', className)} {...rest} />}
    </FieldShell>
  );
}

type TextareaProps = ComponentProps<'textarea'> & { label: string; error?: string; hint?: ReactNode; optional?: boolean; wrapperClassName?: string };

export function Textarea({ label, error, hint, optional, wrapperClassName, className, ...rest }: TextareaProps) {
  return (
    <FieldShell label={label} error={error} hint={hint} optional={optional} className={wrapperClassName}>
      {(a11y) => <textarea {...a11y} className={cn(control, 'min-h-28 py-2.5 leading-relaxed', className)} {...rest} />}
    </FieldShell>
  );
}

export const controlClass = control;
