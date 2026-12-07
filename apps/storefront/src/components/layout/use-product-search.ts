'use client';

import { useEffect, useState } from 'react';
import type { CursorPage, ProductCardDTO } from '@jan/shared';
import { api } from '@/lib/api/client';

export function useProductSearch(term: string) {
  // Results remember the term they answer, so "loading" and "too short" are derived, not set in the effect.
  const [found, setFound] = useState<{ term: string; items: ProductCardDTO[] }>({ term: '', items: [] });
  const [active, setActive] = useState(-1);
  const searchable = term.length >= 2;

  // Debounced live search against the real catalogue API.
  useEffect(() => {
    if (!searchable) return;
    const ctrl = new AbortController();
    const t = window.setTimeout(() => {
      api<CursorPage<ProductCardDTO>>(`/catalog/products?q=${encodeURIComponent(term)}&limit=6`, { signal: ctrl.signal })
        .then((page) => {
          setFound({ term, items: page.items });
          setActive(-1);
        })
        .catch(() => {
          if (!ctrl.signal.aborted) setFound((prev) => ({ term, items: prev.items }));
        });
    }, 220);
    return () => {
      window.clearTimeout(t);
      ctrl.abort();
    };
  }, [term, searchable]);

  return {
    results: searchable ? found.items : [],
    loading: searchable && found.term !== term,
    active,
    setActive,
  };
}
