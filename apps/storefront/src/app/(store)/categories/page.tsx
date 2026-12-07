import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { CenteredHeading } from '@/components/home/sections';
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
    <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {categories.map((c) => (
        <Link key={c.id} href={`/categories/${c.slug}`} className="group flex flex-col overflow-hidden rounded-xl border border-line bg-cream shadow-[0_6px_18px_-14px_rgb(60_40_10/0.5)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-card">
          <div className="relative aspect-[4/3] overflow-hidden">
            {c.image && <Image src={c.image.url} alt={c.image.alt} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.06]" />}
          </div>
          <div className="bg-[linear-gradient(180deg,var(--color-cream),var(--color-gold-soft))] px-4 py-4 text-center">
            <h2 className="font-serif text-xl">{c.name}</h2>
            {c.description && <p className="mt-1 line-clamp-2 text-[13px] text-muted">{c.description}</p>}
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function CategoriesPage() {
  const t = useTranslations('app.store.categories.page');
  return (
    <div className="container-page pb-20 pt-12">
      <CenteredHeading eyebrow={t('shopByCategory')} title={t('explore')} accent="Our Categories" />
      <Suspense fallback={<Skeleton className="h-80 w-full" />}>
        <CategoryGrid />
      </Suspense>
    </div>
  );
}
