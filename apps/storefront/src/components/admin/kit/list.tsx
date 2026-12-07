'use client';

import { useLabel } from '@/i18n/labels';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/misc';
import { Skeleton } from '@/components/ui/spinner';
import { cn } from '@/lib/cn';

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  align?: 'right';
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  empty,
  onRowClick,
}: {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  loading?: boolean;
  empty?: ReactNode;
  onRowClick?: (row: T) => void;
}) {
  const tl = useTranslations('components.admin.kit.list');
  const L = useLabel();
  if (loading && !rows)
    return (
      <div className="flex flex-col gap-2 p-5">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-11 w-full rounded-lg" />
        ))}
      </div>
    );
  if (!rows || rows.length === 0)
    return <div className="p-5">{empty ?? <EmptyState title={tl('nothingHereYet')} />}</div>;
  return (
    <div className={cn('overflow-x-auto transition-opacity', loading && 'opacity-60')}>
      <table className="w-full min-w-[640px] text-left text-[14px]">
        <thead>
          <tr className="border-line bg-cream/50 text-ink-soft border-b text-[12.5px]">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn(
                  'px-5 py-3 font-semibold',
                  c.align === 'right' && 'text-right',
                  c.className,
                )}
              >
                {L(c.header)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-line divide-y">
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              // Clickable rows must also open from the keyboard.
              tabIndex={onRowClick ? 0 : undefined}
              onKeyDown={onRowClick ? (e) => e.key === 'Enter' && onRowClick(row) : undefined}
              className={cn(
                'hover:bg-cream/40 transition-colors',
                onRowClick &&
                  'focus-visible:bg-cream/60 focus-visible:outline-herb cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2',
              )}
            >
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={cn(
                    'px-5 py-3.5 align-middle',
                    c.align === 'right' && 'text-right tabular-nums',
                    c.className,
                  )}
                >
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  total,
  onPage,
}: {
  page: number;
  totalPages: number;
  total: number;
  onPage: (p: number) => void;
}) {
  const tl = useTranslations('components.admin.kit.list');
  if (totalPages <= 1)
    return total > 0 ? (
      <p className="border-line text-muted border-t px-5 py-3 text-[13px]">{tl('total', { total })}</p>
    ) : null;
  return (
    <div className="border-line text-muted flex items-center justify-between gap-3 border-t px-5 py-3 text-[13px]">
      <span>
        {tl('pageOfTotal', { page, totalPages, total })}</span>
      <div className="flex gap-2">
        <Button
          size="xs"
          pill
          variant="outline"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          icon={<ChevronLeft className="size-3.5" />}
        >
          {tl('prev')}</Button>
        <Button
          size="xs"
          pill
          variant="outline"
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
          iconRight={<ChevronRight className="size-3.5" />}
        >
          {tl('next')}</Button>
      </div>
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [local, setLocal] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => local !== value && onChange(local), 350);
    return () => clearTimeout(t);
  }, [local, value, onChange]);
  return (
    <label className="relative block w-full sm:w-72">
      <span className="sr-only">{placeholder}</span>
      <Search className="text-faint pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2" />
      <input
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder={placeholder}
        className="border-line-strong/70 bg-paper placeholder:text-faint h-10 w-full rounded-full border pr-4 pl-10 text-[14px]"
      />
    </label>
  );
}
