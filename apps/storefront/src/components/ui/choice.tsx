'use client';

import { useTranslations } from 'next-intl';
import { Check, Minus, Plus, Star } from 'lucide-react';
import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Spinner } from './spinner';

// RadioGroup lives in its own file; re-exported so `@/components/ui/choice` imports keep working.
export { RadioGroup, type RadioOption } from './radio-group';

/* ------------------------------------------------------------------ Checkbox & switch */

type CheckboxProps = Omit<ComponentProps<'input'>, 'type'> & { label: ReactNode; description?: ReactNode; hideLabel?: boolean };

export function Checkbox({ label, description, hideLabel, className, id: givenId, ...rest }: CheckboxProps) {
  const autoId = useId();
  const id = givenId ?? autoId;
  return (
    <label htmlFor={id} className={cn('inline-flex cursor-pointer items-start gap-3 text-[14px]', rest.disabled && 'cursor-not-allowed opacity-50', className)}>
      <input id={id} type="checkbox" className="peer sr-only" {...rest} />
      <span aria-hidden className="mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border border-line-strong bg-paper text-paper transition-colors duration-200 peer-checked:border-herb peer-checked:bg-herb peer-focus-visible:ring-2 peer-focus-visible:ring-gold/40 [&>svg]:scale-0 peer-checked:[&>svg]:scale-100">
        <Check className="size-3 transition-transform duration-150" strokeWidth={3.2} />
      </span>
      <span className={cn(hideLabel && 'sr-only')}>
        <span className="text-ink-soft">{label}</span>
        {description && <span className="mt-0.5 block text-[13px] text-muted">{description}</span>}
      </span>
    </label>
  );
}

export function Switch({ label, checked, onChange, disabled, className }: { label: ReactNode; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean; className?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)} className={cn('inline-flex items-center gap-3 text-[14px] text-ink-soft disabled:opacity-50 focus-visible:outline-none [&:focus-visible>span]:ring-2 [&:focus-visible>span]:ring-gold/40', className)}>
      <span aria-hidden className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200', checked ? 'bg-herb' : 'bg-line-strong')}>
        <span className={cn('absolute left-0.5 top-0.5 size-5 rounded-full bg-paper shadow transition-transform duration-200', checked && 'translate-x-5')} />
      </span>
      {label}
    </button>
  );
}

/* ------------------------------------------------------------------ Chip */

export function ToggleChip({ pressed, onClick, children, className }: { pressed: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick} className={cn('inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-[13px] font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-deep', pressed ? 'border-herb bg-herb text-paper' : 'border-line-strong/70 bg-paper text-ink-soft hover:border-herb/60 hover:text-ink', className)}>
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ Quantity stepper */

interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max: number;
  label: string;
  busy?: boolean;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'outline' | 'solid';
  /** Shown on the minus button when the next step would remove the item. */
  removeLabel?: string;
  className?: string;
}

export function QuantityStepper({ value, onChange, min = 1, max, label, busy, size = 'md', tone = 'outline', removeLabel, className }: StepperProps) {
  const t = useTranslations('components.ui.choice');
  const h = { sm: 'h-10', md: 'h-11', lg: 'h-12' }[size];
  const w = { sm: 'w-10', md: 'w-11', lg: 'w-12' }[size];
  const solid = tone === 'solid';
  return (
    <div role="group" aria-label={label} className={cn('inline-flex items-center justify-between overflow-hidden rounded-lg', solid ? 'bg-herb text-paper' : 'border border-line-strong bg-paper text-ink', h, className)}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={busy || value <= min} aria-label={value - 1 < 1 && removeLabel ? removeLabel : t('decreaseQuantity')} className={cn('inline-flex h-full items-center justify-center transition-colors disabled:opacity-35', w, solid ? 'hover:bg-herb-deep' : 'hover:bg-cream')}>
        <Minus className="size-4" />
      </button>
      <span className="min-w-8 flex-1 text-center text-[15px] font-semibold tabular-nums" aria-live="polite">
        {busy ? <Spinner className="mx-auto size-4" /> : value}
      </span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={busy || value >= max} aria-label={t('increaseQuantity')} className={cn('inline-flex h-full items-center justify-center transition-colors disabled:opacity-35', w, solid ? 'hover:bg-herb-deep' : 'hover:bg-cream')}>
        <Plus className="size-4" />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ Star rating input */

export function StarRatingInput({ value, onChange, label = 'Rating', size = 'md' }: { value: number; onChange: (v: number) => void; label?: string; size?: 'md' | 'lg' }) {
  const t = useTranslations('components.ui.choice');
  const name = useId();
  const px = size === 'lg' ? 'size-8' : 'size-7';
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-medium text-ink-soft">{label}</legend>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer p-0.5 has-[:focus-visible]:rounded has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold/40">
            <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" aria-label={t('star', { n, value: n > 1 ? 's' : '' })} />
            <Star aria-hidden className={cn(px, 'transition-colors', n <= value ? 'fill-gold text-gold' : 'text-line-strong')} strokeWidth={1.3} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
