import 'server-only';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { cn } from '@/lib/cn';

/**
 * Decorative artwork supplied by the brand (transparent PNGs). Drop the files at these paths
 * under /public; any that are not there yet are simply not rendered.
 */
const ORNAMENTS = {
  paisley: '/images/decorations/paisley/paisley-swirl.png',
  leaves: '/images/decorations/floral/green-leaves.png',
  floral: '/images/decorations/floral/floral-side.png',
  sprig: '/images/decorations/floral/botanical-sprig.png',
  temple: '/images/decorations/architectural/temple.png',
} as const;

export type OrnamentName = keyof typeof ORNAMENTS;

const present = (src: string) => existsSync(path.join(process.cwd(), 'public', src));

export function Ornament({
  name,
  className,
  flip = false,
}: {
  name: OrnamentName;
  className?: string;
  flip?: boolean;
}) {
  const src = ORNAMENTS[name];
  if (!src || !present(src)) return null;
  // Unknown intrinsic size and purely decorative: a plain <img> sized by CSS width.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      aria-hidden
      loading="lazy"
      decoding="async"
      className={cn('pointer-events-none h-auto select-none', flip && '-scale-x-100', className)}
    />
  );
}
