'use client';

import { useLabel } from '@/i18n/labels';
import { Check, ChevronDown } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { useDropdown } from './use-dropdown';

export interface DropdownOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

interface DropdownProps<T extends string> {
  value: T | null;
  options: DropdownOption<T>[];
  onChange: (value: T) => void;
  /** Visible label (also used as the accessible name). Use `ariaLabel` when there is no visible label. */
  label?: string;
  ariaLabel?: string;
  placeholder?: string;
  hint?: ReactNode;
  error?: string;
  size?: 'sm' | 'md';
  /** 'field' = full-width form control, 'inline' = compact toolbar control. */
  appearance?: 'field' | 'inline';
  prefix?: ReactNode;
  disabled?: boolean;
  className?: string;
  align?: 'start' | 'end';
}

/**
 * Custom select (WAI-ARIA listbox pattern): Arrow keys, Home/End, type-ahead, Enter/Space
 * to choose, Escape to close. Replaces native <select> everywhere for a consistent look.
 */
export function Dropdown<T extends string>({
  value,
  options,
  onChange,
  label,
  ariaLabel,
  placeholder = 'Choose…',
  hint,
  error,
  size = 'md',
  appearance = 'field',
  prefix,
  disabled,
  className,
  align = 'start',
}: DropdownProps<T>) {
  const L = useLabel();
  const id = useId();
  const { open, setOpen, active, setActive, root, list, openList, choose, onKeyDown } = useDropdown({ value, options, onChange, disabled });
  const selected = options.find((o) => o.value === value) ?? null;

  const isField = appearance === 'field';
  return (
    <div ref={root} className={cn('relative flex flex-col gap-1.5', !isField && 'inline-flex', className)}>
      {label && (
        <span id={`${id}-label`} className="text-[13px] font-medium text-ink-soft">
          {label}
        </span>
      )}
      <div className="relative">
      <button
        type="button"
        id={`${id}-button`}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-labelledby={label ? `${id}-label ${id}-button` : undefined}
        aria-label={label ? undefined : ariaLabel}
        aria-activedescendant={open ? `${id}-opt-${active}` : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={cn(
          'group flex w-full items-center justify-between gap-2 border bg-paper text-left text-ink transition-[border-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 disabled:cursor-not-allowed disabled:opacity-60',
          isField ? 'rounded-lg px-3.5' : 'rounded-full px-4',
          size === 'sm' ? 'h-9 text-[13px]' : 'h-11 text-[15px]',
          open ? 'border-herb ring-2 ring-herb/10' : 'border-line-strong/70 hover:border-herb/60',
          error && 'border-danger',
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {prefix && <span className="shrink-0 text-muted">{prefix}</span>}
          <span className={cn('truncate', !selected && 'text-faint')}>{L(selected?.label ?? placeholder)}</span>
        </span>
        <ChevronDown aria-hidden className={cn('size-4 shrink-0 text-muted transition-transform duration-200', open && 'rotate-180')} />
      </button>
      <ul
        ref={list}
        id={`${id}-list`}
        role="listbox"
        aria-labelledby={label ? `${id}-label` : undefined}
        aria-label={label ? undefined : ariaLabel}
        tabIndex={-1}
        className={cn(
          'absolute top-full z-50 mt-1.5 max-h-72 min-w-full overflow-y-auto rounded-xl border border-line bg-paper p-1.5 shadow-pop transition-[opacity,transform] duration-150 origin-top',
          align === 'end' ? 'right-0' : 'left-0',
          open ? 'visible scale-100 opacity-100' : 'invisible scale-[0.98] opacity-0',
        )}
      >
        {options.map((o, i) => {
          const isSelected = o.value === value;
          return (
            <li
              key={o.value}
              id={`${id}-opt-${i}`}
              data-index={i}
              role="option"
              aria-selected={isSelected}
              aria-disabled={o.disabled || undefined}
              onMouseEnter={() => !o.disabled && setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(i)}
              className={cn(
                'flex cursor-pointer items-start justify-between gap-3 rounded-lg px-3 py-2 text-[14px] text-ink-soft',
                i === active && 'bg-cream text-ink',
                isSelected && 'font-semibold text-herb',
                o.disabled && 'cursor-not-allowed opacity-45',
              )}
            >
              <span className="min-w-0">
                <span className="block whitespace-nowrap">{L(o.label)}</span>
                {o.description && <span className="block text-[12px] font-normal text-muted">{o.description}</span>}
              </span>
              {isSelected && <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-deep" />}
            </li>
          );
        })}
      </ul>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[13px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
