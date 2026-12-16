import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { SectionHeading } from '@/components/home/section-heading';
import { EmptyState } from '@/components/ui/misc';
import { Skeleton } from '@/components/ui/spinner';
import { getCategories } from '@/lib/api/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('allCategories'), alternates: { canonical: '/categories' } };
}

async function CategoryGrid() {
  const t = await getTranslations('app.store.categories.page');
  const categories = await getCategories();
  if (categories.length === 0) return <EmptyState title={t('noCategoriesYet')} description={t('ourPantryIsBeingStocked')} />;
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
      {categories.map((c) => (
        <Link key={c.id} href={`/categories/${c.slug}`} className="group flex flex-col">
          <div className="bg-cream relative aspect-square overflow-hidden rounded-[18px]">
            {c.image && <Image src={c.image.url} alt={c.image.alt} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none" />}
          </div>
          <h2 className="text-ink group-hover:text-herb mt-3.5 font-sans text-[19px] font-semibold tracking-[-0.01em]">{c.name}</h2>
          {c.description && <p className="text-muted mt-1 line-clamp-2 text-[14.5px]">{c.description}</p>}
        </Link>
      ))}
    </div>
  );
}

export default function CategoriesPage() {
  const t = useTranslations('app.store.categories.page');
  return (
    <div className="container-page pt-12 pb-20 md:pt-16">
      <SectionHeading title={t('shopByCategory')} className="mb-10" />
      <Suspense fallback={<Skeleton className="h-80 w-full" />}>
        <CategoryGrid />
      </Suspense>
    </div>
  );
}
