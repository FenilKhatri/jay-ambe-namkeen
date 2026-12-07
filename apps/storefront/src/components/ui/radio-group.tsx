'use client';

import { useLabel } from '@/i18n/labels';
import { Check } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface RadioOption<T extends string> {
  value: T;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  /** Extra content rendered inside 'card' radios (badges, meta). */
  meta?: ReactNode;
}

interface RadioGroupProps<T extends string> {
  name: string;
  value: T | null;
  options: RadioOption<T>[];
  onChange: (value: T) => void;
  legend: string;
  hideLegend?: boolean;
  /** list = dot + label rows, card = selectable tiles, chip = compact pills (e.g. pack sizes). */
  variant?: 'list' | 'card' | 'chip';
  columns?: 1 | 2 | 3 | 4;
  className?: string;
}

/** Native radio inputs (keyboard/AT behaviour for free) with brand styling. */
export function RadioGroup<T extends string>({ name, value, options, onChange, legend, hideLegend, variant = 'list', columns = 1, className }: RadioGroupProps<T>) {
  const L = useLabel();
  const id = useId();
  const cols = { 1: '', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'grid-cols-2 sm:grid-cols-4' }[columns];
  return (
    <fieldset className={className}>
      <legend className={cn('mb-2.5 text-[13px] font-medium text-ink-soft', hideLegend && 'sr-only')}>{L(legend)}</legend>
      <div className={cn(variant === 'chip' ? 'flex flex-wrap gap-2' : cn('grid gap-2.5', cols))}>
        {options.map((o) => {
          const checked = o.value === value;
          const inputId = `${id}-${o.value}`;
          const input = (
            <input id={inputId} type="radio" name={name} value={o.value} checked={checked} disabled={o.disabled} onChange={() => onChange(o.value)} className="peer sr-only" />
          );
          if (variant === 'chip') {
            return (
              <label key={o.value} htmlFor={inputId} className={cn('relative inline-flex h-9 cursor-pointer items-center rounded-full border px-4 text-[13px] font-medium tabular-nums transition-colors duration-200 peer-focus-visible:ring-2 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold/40', checked ? 'border-herb bg-herb text-paper' : 'border-line-strong/70 bg-paper text-ink-soft hover:border-herb/60', o.disabled && 'cursor-not-allowed opacity-45 line-through')}>
                {input}
                {L(o.label)}
              </label>
            );
          }
          if (variant === 'card') {
            return (
              <label key={o.value} htmlFor={inputId} className={cn('relative flex cursor-pointer flex-col gap-1 rounded-xl border bg-paper p-4 text-[14px] transition-[border-color,box-shadow] duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold/40', checked ? 'border-herb shadow-[0_0_0_1px_var(--color-herb)]' : 'border-line hover:border-herb/50', o.disabled && 'cursor-not-allowed opacity-55')}>
                {input}
                <span className="flex items-start justify-between gap-3">
                  <span className="font-medium text-ink">{L(o.label)}</span>
                  <span aria-hidden className={cn('mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors', checked ? 'border-herb bg-herb text-paper' : 'border-line-strong')}>
                    {checked && <Check className="size-3" strokeWidth={3} />}
                  </span>
                </span>
                {o.description && <span className="text-ink-soft">{L(o.description)}</span>}
                {o.meta}
              </label>
            );
          }
          return (
            <label key={o.value} htmlFor={inputId} className={cn('flex cursor-pointer items-start gap-3 py-1 text-[15px]', o.disabled && 'cursor-not-allowed opacity-50')}>
              {input}
              <span aria-hidden className={cn('mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-gold/40', checked ? 'border-herb' : 'border-line-strong')}>
                <span className={cn('size-2.5 rounded-full bg-herb transition-transform duration-200', checked ? 'scale-100' : 'scale-0')} />
              </span>
              <span>
                <span className={cn(checked ? 'font-medium text-ink' : 'text-ink-soft')}>{L(o.label)}</span>
                {o.description && <span className="block text-[13px] text-muted">{L(o.description)}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
