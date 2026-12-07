'use client';

import { useFormat } from '@/i18n/format';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import type { PagedResult, ReviewDTO, ReviewSummaryDTO } from '@jan/shared';
import { Button } from '@/components/ui/button';
import { StarRatingInput } from '@/components/ui/choice';
import { Dialog } from '@/components/ui/dialog';
import { Input, Textarea } from '@/components/ui/field';
import { Rating } from '@/components/ui/misc';
import { useToast } from '@/components/ui/toast';
import { api, ApiError, errorMessage } from '@/lib/api/client';
import { loginUrl } from '@/lib/pending-action';
import { useSession } from '@/providers/session-provider';

interface Eligibility {
  eligible: boolean;
  alreadyReviewed: boolean;
  orderId: string | null;
}

const formSchema = z.object({
  rating: z.number().int().min(1, 'Choose a rating').max(5),
  title: z.string().trim().max(100).optional(),
  body: z.string().trim().min(10, 'Please write at least 10 characters').max(2000),
});
type FormValues = z.infer<typeof formSchema>;

export function ProductReviews({ productId, slug, summary, initial }: { productId: string; slug: string; summary: ReviewSummaryDTO; initial: PagedResult<ReviewDTO> | null }) {
  const F = useFormat();
  const t = useTranslations('components.product.reviews');
  const { user } = useSession();
  const { toast } = useToast();
  const [reviews, setReviews] = useState(initial?.items ?? []);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initial?.totalPages ?? 0);
  const [eligibility, setEligibility] = useState<Eligibility | null>(null);
  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues: { rating: 0, title: '', body: '' } });
  const rating = form.watch('rating');

  const startReview = async () => {
    if (!user) {
      window.location.assign(loginUrl(`/products/${slug}#reviews`));
      return;
    }
    setChecking(true);
    try {
      const e = await api<Eligibility>(`/account/products/${productId}/review-eligibility`);
      setEligibility(e);
      if (e.eligible) setOpen(true);
      else toast({ tone: 'info', title: e.alreadyReviewed ? t('youHaveAlreadyReviewedThis') : t('reviewsAreForVerifiedPurchases'), description: e.alreadyReviewed ? undefined : t('youCanReviewThisProduct') });
    } catch (err) {
      toast({ tone: 'error', title: t('couldNotStartAReview'), description: errorMessage(err) });
    } finally {
      setChecking(false);
    }
  };

  const submit = form.handleSubmit(async (values) => {
    if (!eligibility?.orderId) return;
    try {
      await api(`/account/products/${productId}/reviews`, { method: 'POST', body: { ...values, title: values.title || undefined, orderId: eligibility.orderId } });
      setOpen(false);
      form.reset();
      setEligibility({ ...eligibility, eligible: false, alreadyReviewed: true });
      toast({ tone: 'success', title: t('thankYouForYourReview'), description: t('itWillAppearHereOnce') });
    } catch (err) {
      if (err instanceof ApiError) for (const [k, m] of Object.entries(err.fields)) if (k in values) form.setError(k as keyof FormValues, { message: m });
      toast({ tone: 'error', title: t('reviewNotSubmitted'), description: errorMessage(err) });
    }
  });

  const loadMore = async () => {
    const next = await api<PagedResult<ReviewDTO>>(`/catalog/products/${slug}/reviews?page=${page + 1}&limit=6`);
    setReviews((r) => [...r, ...next.items]);
    setPage(page + 1);
    setTotalPages(next.totalPages);
  };

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="scroll-mt-28 border-t border-line pt-16">
      <div className="grid gap-12 lg:grid-cols-[320px_1fr]">
        <div>
          <p className="eyebrow mb-3">{t('customerReviews')}</p>
          <h2 id="reviews-heading" className="text-4xl">
            {summary.count > 0 ? (
              <>
                {summary.average.toFixed(1)} <span className="text-2xl text-muted">/ 5</span>
              </>
            ) : (
              t('noReviewsYet')
            )}
          </h2>
          {summary.count > 0 && <Rating value={summary.average} count={summary.count} size="md" className="mt-2" />}
          {summary.count > 0 && (
            <dl className="mt-6 flex flex-col gap-2">
              {([5, 4, 3, 2, 1] as const).map((star) => {
                const n = summary.distribution[star];
                const pct = summary.count ? Math.round((n / summary.count) * 100) : 0;
                return (
                  <div key={star} className="flex items-center gap-3 text-[13px]">
                    <dt className="w-6 tabular-nums text-muted">{star}★</dt>
                    <dd className="flex flex-1 items-center gap-3">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand">
                        <span className="block h-full rounded-full bg-saffron" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="w-8 text-right tabular-nums text-muted">{n}</span>
                    </dd>
                  </div>
                );
              })}
            </dl>
          )}
          <Button variant="outline" className="mt-8 w-full" loading={checking} onClick={() => void startReview()}>
            {t('writeAReview')}</Button>
          <p className="mt-3 text-[12px] text-muted">{t('onlyCustomersWhoHaveReceived')}</p>
        </div>

        <div>
          {reviews.length === 0 ? (
            <p className="text-[15px] text-muted">{t('beTheFirstToShare')}</p>
          ) : (
            <ul className="divide-y divide-line">
              {reviews.map((r) => (
                <li key={r.id} className="py-7 first:pt-0">
                  <div className="flex items-center justify-between gap-4">
                    <Rating value={r.rating} />
                    <span className="text-[12px] text-muted">{F.date(r.createdAt)}</span>
                  </div>
                  {r.title && <h3 className="mt-3 text-xl">{r.title}</h3>}
                  <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{r.body}</p>
                  <p className="mt-3 text-[13px] text-muted">
                    {r.authorName}
                    {r.verifiedPurchase && <span className="ml-2 text-success">{t('verifiedPurchase')}</span>}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {page < totalPages && (
            <Button variant="ghost" className="mt-4" onClick={() => void loadMore()}>
              {t('showMoreReviews')}</Button>
          )}
        </div>
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} title={t('reviewThisProduct')} description={t('yourReviewHelpsOtherSnack')}>
        <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
          <div>
            <StarRatingInput value={rating} onChange={(n) => form.setValue('rating', n, { shouldValidate: true })} label={t('yourRating')} size="lg" />
            {form.formState.errors.rating && <p role="alert" className="mt-1 text-[13px] text-danger">{form.formState.errors.rating.message}</p>}
          </div>
          <Input label={t('title')} optional {...form.register('title')} error={form.formState.errors.title?.message} />
          <Textarea label={t('yourReview')} {...form.register('body')} error={form.formState.errors.body?.message} placeholder={t('freshnessTasteCrunchPackaging')} />
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t('cancel')}</Button>
            <Button type="submit" loading={form.formState.isSubmitting}>
              {t('submitReview')}</Button>
          </div>
          {eligibility?.orderId && (
            <p className="text-[12px] text-muted">
              {t.rich('linkedToYourDeliveredOrder', { link0: (c) => <Link href={`/account/orders/${eligibility.orderId}`} className="underline">{c}</Link> })}</p>
          )}
        </form>
      </Dialog>
    </section>
  );
}
