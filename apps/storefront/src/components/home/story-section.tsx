import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';

/** Who makes the snacks, in two lines and one photograph, with a way into the full story. */
export function StorySection({ description }: { description: string }) {
  const t = useTranslations('components.home.storySection');
  return (
    <section aria-labelledby="home-story" className="py-6 md:py-10">
      <div className="container-page">
        <div className="bg-cream grid overflow-hidden rounded-[28px] lg:grid-cols-2">
          <div className="flex flex-col justify-center px-6 py-12 sm:px-10 md:py-16 lg:px-14">
            <h2 id="home-story" className="text-ink max-w-[16ch] text-[clamp(2.5rem,4.4vw,3.8rem)]">
              {t('title')}
            </h2>
            <p className="text-ink-soft mt-5 max-w-md text-[17px] leading-relaxed">{description}</p>
            <Link
              href="/about"
              className="text-herb decoration-gold hover:text-herb-deep mt-8 w-fit text-[16px] font-semibold underline decoration-2 underline-offset-[6px]"
            >
              {t('readOurStory')}
            </Link>
          </div>
          <div className="relative min-h-[280px] sm:min-h-[360px]">
            <Image
              src="/images/hero/hero-3.jpg"
              alt={t('photoAlt')}
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover object-[82%_center]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
