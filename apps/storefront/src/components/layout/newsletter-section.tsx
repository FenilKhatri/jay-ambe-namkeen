import { useTranslations } from 'next-intl';
import { Heart, Mail } from 'lucide-react';
import Image from 'next/image';
import { EDITORIAL_BG, EditorialEyebrow } from '@/components/ui/editorial-heading';
import { cn } from '@/lib/cn';
import { NewsletterForm } from './newsletter-form';

/** Light editorial newsletter sign-up. Homepage only, so it no longer rides along on every page. */
export function NewsletterSection() {
  const t = useTranslations('components.layout.newsletterSection');
  return (
    <section
      className={cn(EDITORIAL_BG, 'relative isolate overflow-hidden')}
      aria-labelledby="newsletter-title"
    >
      {/* Background atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-40 -right-40 h-[500px] w-[500px] rounded-full border border-[#A78255]/10" />
        <div className="absolute -top-20 -right-20 h-[350px] w-[350px] rounded-full border border-[#A78255]/10" />
      </div>

      <div className="container-page py-16 md:py-24 lg:py-28">
        {/* Editorial top line */}
        <div className="mb-12 flex items-center justify-between border-t border-[#D9CFC0] pt-6 md:mb-16">
          <EditorialEyebrow>{t('stayConnected')}</EditorialEyebrow>

          <span className="hidden font-serif text-sm text-[#A08B73] italic sm:block">
            {t('aLittleInspirationDelivered')}</span>
        </div>

        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Image composition */}
          <div className="relative lg:col-span-4">
            <div className="relative aspect-[5/4] overflow-hidden bg-[#DED5C8] sm:aspect-[16/9] lg:aspect-[4/5]">
              <Image
                src="/images/hero/hero-3.jpg"
                alt=""
                fill
                sizes="(min-width: 1024px) 33vw, 100vw"
                className="object-cover object-[80%_center] transition-transform duration-1000 hover:scale-[1.04]"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#2B1710]/40 via-transparent to-transparent" />

              <div className="absolute inset-4 border border-white/35 sm:inset-5" />

              <div className="absolute right-8 bottom-8 left-8">
                <span className="text-[9px] font-semibold tracking-[0.25em] text-white/85 uppercase">
                  {t('aNoteFromUs')}</span>
                <p className="mt-2 max-w-[220px] font-serif text-2xl leading-snug text-white italic sm:text-3xl">
                  {t('beautifulThingsDeserveToBe')}</p>
              </div>
            </div>

            {/* Decorative image caption */}
            <div className="mt-4 flex items-center justify-between">
              <span className="text-[9px] tracking-[0.2em] text-[#A08D77] uppercase">
                {t('theArtOfEverydayLiving')}</span>
              <span className="h-px w-10 bg-[#A78255]/50" />
            </div>
          </div>

          {/* Newsletter heading */}
          <div className="lg:col-span-4">
            <span className="mb-6 block font-serif text-5xl text-[#A78255]/50 italic">01.</span>

            <h2
              id="newsletter-title"
              className="font-serif text-5xl leading-[1.05] tracking-[-0.045em] text-[#35291F] sm:text-6xl lg:text-[64px]"
            >
              {t.rich('aLittleMoreInspiration', { br0: () => <br />, em1: (c) => <em className="font-normal text-[#92775A]">{c}</em> })}</h2>

            <p className="mt-7 max-w-sm text-[14px] leading-8 text-[#817466] md:text-[15px]">
              {t('getTheLatestCollectionsThoughtful')}</p>

            <div className="mt-8 flex items-center gap-3">
              <span className="h-px w-10 bg-[#A78255]" />
              <span className="text-[9px] font-semibold tracking-[0.24em] text-[#92775A] uppercase">
                {t('somethingLovelyIsOnIts')}</span>
            </div>
          </div>

          {/* Newsletter form */}
          <div className="relative lg:col-span-4">
            <div className="relative border border-[#D9CFC0] bg-[#FAF7F1]/70 p-7 sm:p-9 lg:p-8 xl:p-10">
              <div className="mb-8 flex items-center justify-between">
                <span className="text-[9px] font-semibold tracking-[0.24em] text-[#92775A] uppercase">
                  {t('theNewsletter')}</span>

                <Mail size={19} strokeWidth={1.3} className="text-[#A78255]" />
              </div>

              <h3 className="font-serif text-2xl leading-snug text-[#35291F] sm:text-3xl">
                {t('stayInTheKnow')}</h3>

              <p className="mt-3 text-[13px] leading-6 text-[#817466]">
                {t('freshUpdatesExclusiveOffersAnd')}</p>

              <div className="mt-9">
                <NewsletterForm tone="line" />
              </div>

              <div className="mt-8 flex items-start gap-3 border-t border-[#D9CFC0] pt-6">
                <Heart size={15} strokeWidth={1.5} className="mt-0.5 shrink-0 text-[#A78255]" />

                <p className="text-[11px] leading-5 text-[#968675]">
                  {t('thoughtfulUpdatesOnlyNoUnnecessary')}</p>
              </div>
            </div>

            {/* Offset corner decoration */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-3 -bottom-3 -z-10 h-full w-full border border-[#A78255]/30"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
