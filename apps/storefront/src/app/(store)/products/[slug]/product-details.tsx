import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { ProductDetailDTO } from '@jan/shared';

function Details({
  summary,
  children,
  open = false,
}: {
  summary: string;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details
      open={open}
      className="group border-line border-b [&_summary::-webkit-details-marker]:hidden"
    >
      <summary className="text-ink flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[17px] font-semibold">
        {summary}
        <Plus
          aria-hidden
          className="text-muted size-5 shrink-0 transition-transform duration-200 group-open:rotate-45"
        />
      </summary>
      <div className="text-ink-soft pb-6 text-[16px] leading-relaxed">{children}</div>
    </details>
  );
}

/** Description, ingredients, storage and returns, as a quiet list of expandable rows. */
export function ProductDetails({
  product,
  policyNote,
}: {
  product: ProductDetailDTO;
  policyNote: string;
}) {
  const t = useTranslations('app.store.products.slug.productDetails');
  return (
    <div className="border-line mt-10 border-t">
      {product.description && (
        <Details summary={t('description')} open>
          <div className="space-y-3 whitespace-pre-line">{product.description}</div>
          {product.highlights.length > 0 && (
            <ul className="mt-4 grid gap-2">
              {product.highlights.map((h) => (
                <li key={h} className="flex gap-3">
                  <span aria-hidden className="bg-gold mt-2.5 size-1.5 shrink-0 rounded-full" />
                  {h}
                </li>
              ))}
            </ul>
          )}
        </Details>
      )}
      {product.ingredients.length > 0 && (
        <Details summary={t('ingredients')}>
          <p>{product.ingredients.join(', ')}.</p>
        </Details>
      )}
      {(product.storage || product.shelfLife) && (
        <Details summary={t('storageAndShelfLife')}>
          {product.shelfLife && <p>{product.shelfLife}.</p>}
          {product.storage && <p className="mt-2">{product.storage}</p>}
        </Details>
      )}
      <Details summary={t('returnsAndReplacements')}>
        <p>{policyNote}</p>
        <Link
          href="/return-policy"
          className="text-herb mt-2 inline-block font-semibold underline underline-offset-4"
        >
          {t('readTheFullPolicy')}
        </Link>
      </Details>
    </div>
  );
}
