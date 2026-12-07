import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { ProductDetailDTO } from '@jan/shared';

function Details({ summary, children, open = false }: { summary: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group rounded-2xl border border-line bg-paper px-5 py-4 transition-colors open:border-herb/30 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between font-serif text-[1.25rem]">
        {summary}
        <span aria-hidden className="flex size-8 items-center justify-center rounded-full border border-line-strong text-lg text-gold-deep transition-transform duration-300 group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="pt-4 text-[15px] leading-relaxed text-ink-soft">{children}</div>
    </details>
  );
}

/** Description, ingredients, storage and returns accordions. */
export function ProductDetails({ product, policyNote }: { product: ProductDetailDTO; policyNote: string }) {
  const t = useTranslations('app.store.products.slug.productDetails');
  return (
    <div className="mt-6 flex flex-col gap-3">
      {product.description && (
        <Details summary="Description" open>
          <div className="space-y-3 whitespace-pre-line">{product.description}</div>
          {product.highlights.length > 0 && (
            <ul className="mt-4 grid gap-2">
              {product.highlights.map((h) => (
                <li key={h} className="flex gap-2">
                  <span aria-hidden className="text-herb">
                    —
                  </span>
                  {h}
                </li>
              ))}
            </ul>
          )}
        </Details>
      )}
      {product.ingredients.length > 0 && (
        <Details summary="Ingredients">
          <p>{product.ingredients.join(', ')}.</p>
        </Details>
      )}
      {(product.storage || product.shelfLife) && (
        <Details summary="Storage & shelf life">
          {product.shelfLife && <p>{product.shelfLife}.</p>}
          {product.storage && <p className="mt-2">{product.storage}</p>}
        </Details>
      )}
      <Details summary="Returns & replacements">
        <p>{policyNote}</p>
        <Link href="/return-policy" className="mt-2 inline-block underline underline-offset-4">
          {t('readTheFullPolicy')}</Link>
      </Details>
    </div>
  );
}
