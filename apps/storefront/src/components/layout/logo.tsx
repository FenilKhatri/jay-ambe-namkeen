import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { cn } from '@/lib/cn';

/** Line-drawn lotus used above the wordmark. */
export function LotusMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="M24 3c3.6 4 5 8.3 4.2 13.2L24 22l-4.2-5.8C19 11.3 20.4 7 24 3Z" />
      <path d="M24 22c1.8-6 6.4-10 13-11.4-.6 6.6-5 10.8-13 11.4Z" />
      <path d="M24 22c-1.8-6-6.4-10-13-11.4.6 6.6 5 10.8 13 11.4Z" />
      <path d="M24 22c4.6-2.6 10.4-3.2 17.4-1.6C36.6 24.2 31 25.4 24 22Z" />
      <path d="M24 22c-4.6-2.6-10.4-3.2-17.4-1.6C11.4 24.2 17 25.4 24 22Z" />
      <path d="M14 26h20" strokeLinecap="round" />
    </svg>
  );
}

const TONES = {
  ink: { text: 'text-ink', sub: 'text-gold-deep' },
  paper: { text: 'text-paper', sub: 'text-gold-deep' },
  /** Storefront header: maroon wordmark. */
  brand: { text: 'text-herb', sub: 'text-herb/80' },
  /** Storefront footer: white wordmark, gold tagline. */
  'paper-gold': { text: 'text-paper', sub: 'text-gold' },
} as const;

/**
 * Lotus + serif wordmark. Replaced by the uploaded logo when one is configured in admin.
 * `subtitle` (the store tagline) replaces the small line under the name when given.
 */
export function Logo({
  name = 'Jay Ambe Namkeen',
  logoUrl,
  className,
  tone = 'ink',
  size = 'md',
  subtitle,
}: {
  name?: string;
  logoUrl?: string | null;
  className?: string;
  tone?: keyof typeof TONES;
  size?: 'md' | 'lg' | 'header';
  subtitle?: string | null;
}) {
  const tl = useTranslations('components.layout.logo');
  const words = name.split(' ');
  const main = words.slice(0, 2).join(' ');
  const sub = subtitle || words.slice(2).join(' ') || 'Namkeen';
  const t = TONES[tone];
  return (
    <Link
      href="/"
      aria-label={tl('home', { name })}
      className={cn('group inline-flex flex-col items-center leading-none', t.text, className)}
    >
      {logoUrl ? (
        // Admin-uploaded logos are arbitrary sizes; constrain height only.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt={name} className={size === 'lg' ? 'h-16 w-auto' : 'h-11 w-auto'} />
      ) : (
        <>
          <LotusMark
            className={cn(
              'text-gold',
              size === 'lg'
                ? 'mb-1 h-6 w-10'
                : size === 'header'
                  ? 'mb-0.5 h-[18px] w-8 md:h-5 md:w-9'
                  : 'mb-0.5 h-4 w-7',
            )}
          />
          <span
            className={cn(
              'font-serif tracking-[-0.02em]',
              size === 'lg'
                ? 'text-[2.2rem]'
                : size === 'header'
                  ? 'text-[1.6rem] md:text-[2rem]'
                  : 'text-[1.4rem] md:text-[1.55rem]',
            )}
          >
            {main}
          </span>
          <span
            className={cn(
              'mt-1 font-semibold uppercase',
              subtitle ? 'tracking-[0.18em]' : 'tracking-[0.42em]',
              t.sub,
              size === 'lg' ? 'text-[10px]' : subtitle ? 'text-[7.5px]' : 'text-[8.5px]',
            )}
          >
            {sub}
          </span>
        </>
      )}
    </Link>
  );
}
