'use client';

import { useEffect, useRef, useState } from 'react';
import type { CursorPage, ProductCardDTO } from '@jan/shared';
import { api } from '@/lib/api/client';

/** Accumulated product list with infinite-scroll loading driven by a sentinel element. */
export function useProductFeed(initial: CursorPage<ProductCardDTO>, query: Record<string, string>, fixedCategory?: string) {
  const [items, setItems] = useState(initial.items);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const queryKey = JSON.stringify(query);

  // New server results (filters changed) replace the accumulated list, adjusted during render.
  const [seenInitial, setSeenInitial] = useState(initial);
  if (seenInitial !== initial) {
    setSeenInitial(initial);
    setItems(initial.items);
    setCursor(initial.nextCursor);
    setLoadError(false);
  }

  // Infinite scroll with stable cursor pagination (no duplicates across pages).
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !cursor) return;
    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!entry?.isIntersecting || loadingMore) return;
        setLoadingMore(true);
        try {
          const params = new URLSearchParams(query);
          if (fixedCategory) params.set('category', fixedCategory);
          params.set('cursor', cursor);
          const page = await api<CursorPage<ProductCardDTO>>(`/catalog/products?${params.toString()}`);
          setItems((prev) => [...prev, ...page.items.filter((p) => !prev.some((x) => x.id === p.id))]);
          setCursor(page.nextCursor);
          setLoadError(false);
        } catch {
          setLoadError(true);
        } finally {
          setLoadingMore(false);
        }
      },
      { rootMargin: '600px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [cursor, fixedCategory, loadingMore, queryKey, query]);

  return { items, cursor, loadingMore, loadError, setLoadError, sentinel };
}
