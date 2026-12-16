import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Spinner } from './spinner';

/**
 * Brand button system. Primary = methi green (main actions), gold = haldi yellow for the
 * high-emphasis commerce action on green (Shop now, Buy now), outline/ghost for secondary.
 * Flat: no drop shadows, so colour alone carries the hierarchy.
 */
export type ButtonVariant = 'primary' | 'gold' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'link' | 'light';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 font-semibold transition-[background-color,color,border-color,filter,transform] duration-150 ease-out disabled:pointer-events-none disabled:opacity-50 select-none whitespace-nowrap active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-herb';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-herb text-paper hover:bg-herb-deep',
  gold: 'bg-gold text-ink hover:brightness-95',
  secondary: 'bg-ink text-paper hover:bg-ink-soft',
  outline: 'border border-line-strong text-ink hover:border-ink',
  ghost: 'text-ink-soft hover:bg-cream hover:text-ink',
  danger: 'bg-danger text-paper hover:bg-danger/90',
  link: 'h-auto! px-0! text-ink underline decoration-line-strong underline-offset-4 hover:decoration-gold-deep',
  light: 'border border-paper/45 text-paper hover:border-paper hover:bg-paper/10',
};

const sizes: Record<ButtonSize, string> = {
  xs: 'h-8 px-3 text-[13px]',
  sm: 'h-10 px-4 text-[14px]',
  md: 'h-11 px-5 text-[15px]',
  lg: 'h-13 px-7 text-[16px]',
};

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string, pill = false) {
  return cn(base, variants[variant], sizes[size], pill ? 'rounded-full' : 'rounded-lg', className);
}

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  pill?: boolean;
  icon?: ReactNode;
  iconRight?: ReactNode;
}

type ButtonProps = ComponentProps<'button'> & CommonProps & { loading?: boolean };

export function Button({ variant = 'primary', size = 'md', pill, loading, icon, iconRight, className, children, disabled, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, size, className, pill)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <Spinner className="size-4" /> : icon}
      {children}
      {!loading && iconRight}
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & CommonProps;

export function ButtonLink({ variant = 'primary', size = 'md', pill, icon, iconRight, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClass(variant, size, className, pill)} {...rest}>
      {icon}
      {children}
      {iconRight}
    </Link>
  );
}

interface IconButtonProps extends ComponentProps<'button'> {
  label: string;
  tone?: 'default' | 'light' | 'solid';
}

export function IconButton({ label, tone = 'default', className, children, type = 'button', ...rest }: IconButtonProps) {
  const tones = {
    default: 'text-ink hover:bg-cream',
    light: 'border border-paper/45 text-paper hover:bg-paper hover:text-herb-deep',
    solid: 'bg-paper text-ink ring-1 ring-line hover:bg-cream',
  };
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn('relative inline-flex size-10 items-center justify-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-herb disabled:opacity-40', tones[tone], className)}
      {...rest}
    >
      {children}
    </button>
  );
}
