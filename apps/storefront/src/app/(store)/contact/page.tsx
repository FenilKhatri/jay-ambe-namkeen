import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Mail, MessageCircle, Package, Phone } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ContactForm } from '@/components/contact/contact-form';
import { Ornament } from '@/components/layout/decor';
import { PageHero } from '@/components/layout/page-hero';
import { Skeleton } from '@/components/ui/spinner';
import { getSettings } from '@/lib/api/server';
import { ContactFaqs } from './_components/contact-faqs';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('contactUs'), description: t('questionsAboutAnOrderBulk'), alternates: { canonical: '/contact' } };
}

const pretty = (n: string) => `+91 ${n.replace(/(\d{5})(\d{5})/, '$1 $2')}`;

async function ContactContent() {
  const t = await getTranslations('app.store.contact.page');
  const { contact, delivery, policy } = await getSettings();
  const channels = [
    contact.phone && { Icon: Phone, label: t('callUs'), value: pretty(contact.phone), note: contact.supportHours ?? t('wePickUpDuringShop'), href: `tel:+91${contact.phone}` },
    contact.whatsapp && { Icon: MessageCircle, label: t('whatsapp'), value: pretty(contact.whatsapp), note: t('quickestForOrderQuestions'), href: `https://wa.me/91${contact.whatsapp}` },
    contact.email && { Icon: Mail, label: t('email'), value: contact.email, note: t('weReplyWithinADay'), href: `mailto:${contact.email}` },
  ].filter((c): c is { Icon: typeof Phone; label: string; value: string; note: string; href: string } => Boolean(c));

  return (
    <>
      <section className="container-page grid gap-10 py-14 lg:grid-cols-[0.9fr_1.3fr] lg:gap-14 lg:py-20">
        <div className="flex flex-col gap-4">
          <h2 className="text-[2rem] leading-tight md:text-[2.5rem]">
            {t.rich('talkToARealPerson', { em0: (c) => <em className="text-gold-deep">{c}</em> })}</h2>
          <p className="mb-2 max-w-md text-[15px] leading-relaxed text-ink-soft">{t('weReASmallFamily')}</p>
          {channels.map(({ Icon, label, value, note, href }) => (
            <a key={label} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="group flex items-center gap-4 rounded-2xl border border-line bg-paper p-5 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-herb/40 hover:shadow-[0_18px_36px_-26px_rgb(60_40_10/0.6)]">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-herb text-gold transition-colors group-hover:bg-gold group-hover:text-herb-deep">
                <Icon className="size-5" strokeWidth={1.6} />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] text-muted">{label}</span>
                <span className="block font-serif text-[1.35rem] leading-tight text-ink">{value}</span>
                <span className="block text-[13px] text-muted">{note}</span>
              </span>
            </a>
          ))}
          <Link href="/account/support" className="group flex items-center gap-4 rounded-2xl border border-dashed border-line-strong p-5 transition-colors hover:border-herb">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold-deep">
              <Package className="size-5" strokeWidth={1.6} />
            </span>
            <span>
              <span className="block font-medium text-ink">{t('alreadyOrdered')}</span>
              <span className="block text-[13px] text-muted">{t('messageUsFromYourAccount')}</span>
            </span>
          </Link>
        </div>

        <div className="relative overflow-hidden rounded-[28px] border border-line bg-paper p-6 shadow-[0_30px_60px_-40px_rgb(60_40_10/0.5)] md:p-10">
          <Ornament name="sprig" className="absolute -right-3 -top-4 hidden w-[90px] opacity-70 md:block" flip />
          <h2 className="font-serif text-[1.9rem] leading-tight">{t('sendUsAMessage')}</h2>
          <p className="mb-7 mt-1 text-[15px] text-muted">{t('questionsBulkAndGiftingOrders')}</p>
          <ContactForm />
        </div>
      </section>

      <ContactFaqs delivery={delivery} policy={policy} />
    </>
  );
}

export default function ContactPage() {
  const t = useTranslations('app.store.contact.page');
  return (
    <>
      <PageHero
        crumbs={[{ label: t('home'), href: '/' }, { label: t('contact') }]}
        title={
          <>
            {t.rich('weDLoveToHear', { em: (c) => <em className="text-gold">{c}</em> })}
          </>
        }
        description={t('ordersBulkAndFestiveGifting')}
        image={{ url: '/images/hero/hero-3.jpg', alt: t('heroAlt') }}
        imagePosition="70% center"
      />
      <Suspense fallback={<Skeleton className="container-page my-14 h-[520px] w-full" />}>
        <ContactContent />
      </Suspense>
    </>
  );
}
