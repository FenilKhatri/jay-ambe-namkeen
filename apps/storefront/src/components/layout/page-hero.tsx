import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { Truck, Wallet, Wheat } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatPaise } from '@jan/shared';
import { cn } from '@/lib/cn';

interface Crumb {
  label: string;
  href?: string;
}

interface PageHeroProps {
  title: ReactNode;
  description?: ReactNode;
  image: { url: string; alt: string };
  crumbs: Crumb[];
  /** Optional delivery promise strip (uses live settings). */
  freeDeliveryThreshold?: number;
  children?: ReactNode;
  imagePosition?: string;
}

/** Photographic page header shared by shop, category, about and contact pages. */
export function PageHero({ title, description, image, crumbs, freeDeliveryThreshold, children, imagePosition = 'center' }: PageHeroProps) {
  const t = useTranslations('components.layout.pageHero');
  const L = useLabel();
  return (
    <header className="container-page pt-6">
      <div className="relative isolate overflow-hidden rounded-[28px] bg-herb-deep text-paper">
        <Image src={image.url} alt={image.alt} fill priority sizes="100vw" className="-z-10 object-cover" style={{ objectPosition: imagePosition }} />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(20_24_10/0.82)_0%,rgb(20_24_10/0.55)_45%,rgb(20_24_10/0.15)_80%)]" />
        <div className="flex min-h-[300px] flex-col justify-end px-6 py-10 md:min-h-[360px] md:px-12 md:py-12">
          <nav aria-label={t('breadcrumb')} className="mb-5">
            <ol className="flex flex-wrap items-center gap-2 text-[13px] text-paper/70">
              {crumbs.map((c, i) => (
                <li key={L(c.label)} className="flex items-center gap-2">
                  {i > 0 && <span aria-hidden>/</span>}
                  {c.href ? (
                    <Link href={c.href} className="transition-colors hover:text-gold">
                      {L(c.label)}
                    </Link>
                  ) : (
                    <span aria-current="page" className="text-paper">
                      {L(c.label)}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
          <h1 className="max-w-3xl text-[2.6rem] leading-[1.02] [text-shadow:0_2px_20px_rgb(0_0_0/0.25)] md:text-[4rem]">{L(title)}</h1>
          {description && <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-paper/85">{description}</p>}
          {children}
          {freeDeliveryThreshold !== undefined && (
            <ul className={cn('mt-7 flex flex-wrap gap-2.5 text-[13px]')}>
              {[
                { Icon: Truck, text: freeDeliveryThreshold > 0 ? t('freeDeliveryAbove', { paise: formatPaise(freeDeliveryThreshold) }) : t('freeDelivery') },
                { Icon: Wallet, text: t('payOnDelivery') },
                { Icon: Wheat, text: t('friedFreshInSmallBatches') },
              ].map(({ Icon, text }) => (
                <li key={text} className="inline-flex items-center gap-2 rounded-full border border-paper/20 bg-paper/10 px-3.5 py-1.5 backdrop-blur-sm">
                  <Icon className="size-3.5 text-gold" aria-hidden /> {text}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </header>
  );
}
