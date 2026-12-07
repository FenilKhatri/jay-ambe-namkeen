import { useFormatter, type useFormatter as UseFormatter } from 'next-intl';

type Formatter = ReturnType<typeof UseFormatter>;

const DATE = { day: 'numeric', month: 'short', year: 'numeric' } as const;
const DATE_TIME = { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' } as const;
const WEEK = 7 * 86_400_000;

/** Locale-aware versions of lib/format's date helpers (month names and "x ago" follow the chosen language). */
export function makeFormat(f: Formatter) {
  return {
    date: (iso: string) => f.dateTime(new Date(iso), DATE),
    dateTime: (iso: string) => f.dateTime(new Date(iso), DATE_TIME),
    ago: (iso: string) => {
      const d = new Date(iso);
      return Date.now() - d.getTime() < WEEK ? f.relativeTime(d, Date.now()) : f.dateTime(d, DATE);
    },
    long: (d: Date) => f.dateTime(d, { weekday: 'long', day: 'numeric', month: 'long' }),
  };
}

export function useFormat() {
  return makeFormat(useFormatter());
}
