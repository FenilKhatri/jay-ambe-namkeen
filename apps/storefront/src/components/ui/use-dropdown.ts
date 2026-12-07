'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { DropdownOption } from './dropdown';

/** Open state, active option and keyboard handling (WAI-ARIA listbox pattern) for `Dropdown`. */
export function useDropdown<T extends string>({ value, options, onChange, disabled }: { value: T | null; options: DropdownOption<T>[]; onChange: (value: T) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typeahead = useRef({ text: '', at: 0 });

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const openList = () => {
    if (disabled) return;
    const idx = Math.max(0, options.findIndex((o) => o.value === value));
    setActive(idx);
    setOpen(true);
  };

  const move = (from: number, dir: 1 | -1) => {
    for (let i = 1; i <= options.length; i += 1) {
      const next = (from + dir * i + options.length) % options.length;
      if (!options[next]?.disabled) return next;
    }
    return from;
  };

  const choose = (idx: number) => {
    const opt = options[idx];
    if (!opt || opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!open && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      openList();
      return;
    }
    if (!open) return;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActive((a) => move(a, 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActive((a) => move(a, -1));
        break;
      case 'Home':
        e.preventDefault();
        setActive(move(-1, 1));
        break;
      case 'End':
        e.preventDefault();
        setActive(move(options.length, -1));
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        choose(active);
        break;
      case 'Escape':
      case 'Tab':
        setOpen(false);
        break;
      default:
        if (e.key.length === 1) {
          const now = Date.now();
          typeahead.current = { text: (now - typeahead.current.at < 600 ? typeahead.current.text : '') + e.key.toLowerCase(), at: now };
          const hit = options.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(typeahead.current.text));
          if (hit >= 0) setActive(hit);
        }
    }
  };

  return { open, setOpen, active, setActive, root, list, openList, choose, onKeyDown };
}
