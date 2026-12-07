'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';

/* ==========================================================================
 * MOTION HELPERS
 * ========================================================================== */

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribeToMotion(notify: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}

export function useReducedMotion() {
  return useSyncExternalStore(
    subscribeToMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
}

/** Returns [ref, visible right now, has ever been visible]. */
export function useInView<T extends Element>(threshold = 0.25) {
  const ref = useRef<T>(null);
  const [view, setView] = useState({ now: false, ever: false });

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) =>
        setView((v) => ({ now: entry.isIntersecting, ever: v.ever || entry.isIntersecting })),
      { threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  return [ref, view.now, view.ever] as const;
}

/** Mouse-driven 3D tilt. Children read the --rx and --ry variables. */
export function tilt(max: number) {
  return {
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'mouse') return;
      const el = e.currentTarget;
      const box = el.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width - 0.5;
      const y = (e.clientY - box.top) / box.height - 0.5;
      el.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`);
    },
    onPointerLeave: (e: ReactPointerEvent<HTMLElement>) => {
      e.currentTarget.style.removeProperty('--rx');
      e.currentTarget.style.removeProperty('--ry');
    },
  };
}

/** Horizontal swipe or drag, without triggering the link underneath. */
export function useSwipe(onStep: (direction: 1 | -1) => void) {
  const startX = useRef<number | null>(null);
  const swiped = useRef(false);

  return {
    onPointerDown: (e: ReactPointerEvent) => {
      startX.current = e.clientX;
      swiped.current = false;
    },
    onPointerUp: (e: ReactPointerEvent) => {
      if (startX.current === null) return;
      const distance = e.clientX - startX.current;
      startX.current = null;
      if (Math.abs(distance) < 45) return;
      swiped.current = true;
      onStep(distance < 0 ? 1 : -1);
    },
    onPointerCancel: () => {
      startX.current = null;
    },
    onClickCapture: (e: ReactMouseEvent) => {
      if (!swiped.current) return;
      swiped.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}
