import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/spinner';

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="aspect-[4/5] w-full" />
      <Skeleton className="h-3 w-16" />
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-4 w-20" />
      <Skeleton className="mt-2 h-10 w-full" />
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  const t = useTranslations('components.product.skeletons');
  return (
    <div className="grid gap-10 lg:grid-cols-[240px_1fr] lg:gap-14" aria-busy aria-label={t('loadingProducts')}>
      <div className="hidden flex-col gap-6 lg:flex">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 2xl:grid-cols-4">
        {Array.from({ length: count }, (_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
