import { useTranslations } from 'next-intl';
import { useLabel } from '@/i18n/labels';
import { Star } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { money } from '@/lib/format';

type BadgeTone = 'neutral' | 'herb' | 'saffron' | 'terracotta' | 'danger' | 'success';
const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: 'bg-cream text-ink-soft',
  herb: 'bg-herb-soft text-herb',
  saffron: 'bg-saffron-soft text-[#8a5a12]',
  terracotta: 'bg-terracotta-soft text-terracotta',
  danger: 'bg-terracotta-soft text-danger',
  // Own tint, not herb-soft: the maroon store theme turns herb-soft pink, which read as an error.
  success: 'bg-success/12 text-success',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  const L = useLabel();
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] font-semibold tracking-[0.08em] uppercase',
        BADGE_TONES[tone],
        className,
      )}
    >
      {L(children)}
    </span>
  );
}

export function Rating({
  value,
  count,
  size = 'sm',
  className,
}: {
  value: number;
  count?: number;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const t = useTranslations('components.ui.misc');
  const px = size === 'sm' ? 'size-3.5' : 'size-4.5';
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <span className="inline-flex" aria-hidden>
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={cn(
              px,
              i <= Math.round(value) ? 'fill-saffron text-saffron' : 'fill-sand text-sand',
            )}
            strokeWidth={1}
          />
        ))}
      </span>
      <span className="sr-only">{t('outOf5Stars', { value: value.toFixed(1) })}</span>
      {count !== undefined && <span className="text-muted text-xs">({count})</span>}
    </span>
  );
}

export function Price({
  unitPrice,
  mrp,
  className,
  size = 'md',
}: {
  unitPrice: number;
  mrp: number;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const t = useTranslations('components.ui.misc');
  const discounted = unitPrice < mrp;
  const sizes = { sm: 'text-sm', md: 'text-base', lg: 'text-2xl' };
  return (
    <span className={cn('inline-flex flex-wrap items-baseline gap-x-2', className)}>
      <span className={cn('text-ink font-semibold tabular-nums', sizes[size])}>
        {money(unitPrice)}
      </span>
      {discounted && (
        <>
          <span className="text-faint text-[13px] tabular-nums line-through">
            <span className="sr-only">{t('regularPrice')}</span>
            {money(mrp)}
          </span>
          <span className="text-terracotta text-xs font-semibold">
            {t('off', { value: Math.round(((mrp - unitPrice) / mrp) * 100) })}</span>
        </>
      )}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'border-line-strong/70 flex flex-col items-center justify-center rounded-md border border-dashed px-6 py-16 text-center',
        className,
      )}
    >
      {icon && <div className="text-faint mb-4">{icon}</div>}
      <h3 className="text-2xl">{title}</h3>
      {description && <p className="text-muted mt-2 max-w-md text-[15px]">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

interface SectionHeadingProps {
  eyebrow?: string | null;
  title: string;
  accent?: string | null;
  subtitle?: string | null;
  action?: ReactNode;
  align?: 'left' | 'center';
  className?: string;
}

/** Editorial heading: eyebrow, serif title with an italic accent phrase, optional action. */
export function SectionHeading({
  eyebrow,
  title,
  accent,
  subtitle,
  action,
  align = 'left',
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        'mb-8 flex flex-col gap-4 md:mb-12',
        align === 'center'
          ? 'items-center text-center'
          : 'md:flex-row md:items-end md:justify-between',
        className,
      )}
    >
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className="text-[2rem] leading-[1.05] md:text-[2.75rem]">
          {title} {accent && <em className="text-herb">{accent}</em>}
        </h2>
        {subtitle && <p className="text-muted mt-3 text-[15px] leading-relaxed">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
