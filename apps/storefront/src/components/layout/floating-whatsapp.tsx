'use client';

import { MessageCircle } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

/** WhatsApp shortcut. On phones it rises above the product page's sticky "Add to cart" bar. */
export function FloatingWhatsApp({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const onProduct = pathname.startsWith('/products/');
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className={cn(
        'fixed right-4 z-30 inline-flex size-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_10px_24px_-8px_rgb(0_0_0/0.35)] transition-transform duration-200 hover:-translate-y-0.5 md:right-6 md:bottom-6',
        onProduct ? 'bottom-[92px]' : 'bottom-4',
      )}
    >
      <MessageCircle className="size-6" strokeWidth={1.8} />
    </a>
  );
}
