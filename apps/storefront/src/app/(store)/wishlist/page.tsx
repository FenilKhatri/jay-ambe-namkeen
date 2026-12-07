'use client';

import { useTranslations } from 'next-intl';
import { Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ProductCardDTO } from '@jan/shared';
import { CustomerOnly } from '@/components/checkout/sign-in-prompt';
import { ProductGrid } from '@/components/product/product-card';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/misc';
import { Skeleton } from '@/components/ui/spinner';
import { api } from '@/lib/api/client';
import { useSession } from '@/providers/session-provider';
import { useShop } from '@/providers/shop-provider';

function WishlistItems() {
  const t = useTranslations('app.store.wishlist.page');
  const { wishlist } = useShop();
  const [items, setItems] = useState<ProductCardDTO[] | null>(null);
  useEffect(() => {
    api<{ items: ProductCardDTO[] }>('/account/wishlist').then((r) => setItems(r.items)).catch(() => setItems([]));
  }, []);
  if (!items) return <Skeleton className="h-96 w-full" />;
  // Items un-hearted on this page disappear immediately (state comes from the server-backed set).
  const visible = items.filter((p) => wishlist.has(p.id));
  if (visible.length === 0) {
    return <EmptyState icon={<Heart className="size-8" strokeWidth={1.3} />} title={t('nothingSavedYet')} description={t('tapTheHeartOnAny')} action={<ButtonLink href="/products" pill>{t('browseProducts')}</ButtonLink>} />;
  }
  return <ProductGrid products={visible} />;
}

export default function WishlistPage() {
  const t = useTranslations('app.store.wishlist.page');
  const { user } = useSession();
  return (
    <div className="container-page pb-24 pt-8 md:pt-12">
      <title>{t('wishlistJayAmbeNamkeen')}</title>
      <h1 className="mb-10 text-[2.8rem] leading-none md:text-[3.8rem]">
        {t.rich('yourWishlist', { em0: (c) => <em className="text-gold-deep">{c}</em> })}</h1>
      <CustomerOnly returnTo="/wishlist" title={t('signInToSeeYour')}>
        {user && <WishlistItems />}
      </CustomerOnly>
    </div>
  );
}
