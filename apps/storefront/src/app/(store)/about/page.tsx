import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AboutCta } from '@/components/about/about-cta';
import { AboutHero } from '@/components/about/about-hero';
import { AboutStory } from '@/components/about/about-story';
import { AboutValues } from '@/components/about/about-values';
import { AboutWhy } from '@/components/about/about-why';
import { Skeleton } from '@/components/ui/spinner';
import { getHome, getProducts, getSettings } from '@/lib/api/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('ourStory'), alternates: { canonical: '/about' } };
}

/** Story text, trust points and collage photos all come from admin-managed data. */
async function AboutContent() {
  const [settings, home, products] = await Promise.all([getSettings(), getHome(), getProducts(new URLSearchParams({ limit: '6' }))]);
  const why = home?.sections.find((s) => s.key === 'why_choose_us');
  const photos = products.items.flatMap((p) => p.images.slice(0, 1));

  return (
    <>
      <AboutStory description={settings.store.description} />
      <AboutWhy items={why?.items ?? []} />
      <AboutValues photos={photos} />
    </>
  );
}

export default function AboutPage() {
  return (
    <>
      <AboutHero />
      <Suspense fallback={<Skeleton className="container-page my-16 h-96 w-full" />}>
        <AboutContent />
      </Suspense>
      <AboutCta />
    </>
  );
}
