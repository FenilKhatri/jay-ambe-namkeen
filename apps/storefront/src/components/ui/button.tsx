import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Spinner } from './spinner';

/**
 * Brand button system. Primary = deep olive (main actions), gold = high-emphasis commerce
 * actions on dark/photo backgrounds (Shop now, Buy now), outline/ghost for secondary.
 */
export type ButtonVariant = 'primary' | 'gold' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'link' | 'light';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 font-semibold tracking-[0.01em] transition-[background-color,color,border-color,box-shadow,transform] duration-200 ease-out disabled:pointer-events-none disabled:opacity-50 select-none whitespace-nowrap active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-deep';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-herb text-paper shadow-[0_8px_18px_-12px_rgb(42_54_24/0.9)] hover:bg-herb-deep',
  gold: 'bg-gold text-herb-deep shadow-[0_10px_22px_-12px_rgb(168_121_42/0.9)] hover:bg-[#d9a84f]',
  secondary: 'bg-ink text-paper hover:bg-ink-soft',
  outline: 'border border-herb/70 text-herb hover:border-herb hover:bg-herb hover:text-paper',
  ghost: 'text-ink-soft hover:bg-cream hover:text-ink',
  danger: 'bg-danger text-paper hover:bg-danger/90',
  link: 'h-auto! px-0! text-ink underline decoration-line-strong underline-offset-4 hover:decoration-gold-deep',
  light: 'border border-paper/45 text-paper hover:border-paper hover:bg-paper/10',
};

const sizes: Record<ButtonSize, string> = {
  xs: 'h-8 px-3 text-[12px]',
  sm: 'h-9 px-4 text-[13px]',
  md: 'h-11 px-5 text-[14px]',
  lg: 'h-13 px-7 text-[15px]',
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
    solid: 'bg-paper text-ink shadow-[0_2px_8px_-2px_rgb(60_40_10/0.25)] hover:bg-gold-soft',
  };
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn('relative inline-flex size-10 items-center justify-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-deep disabled:opacity-40', tones[tone], className)}
      {...rest}
    >
      {children}
    </button>
  );
}
