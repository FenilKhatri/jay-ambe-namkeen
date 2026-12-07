export function formatPackSize(value: number, unit: 'g' | 'kg' | 'ml' | 'l' | 'pcs'): string {
  if (unit === 'g' && value >= 1000 && value % 1000 === 0) return `${value / 1000} kg`;
  if (unit === 'ml' && value >= 1000 && value % 1000 === 0) return `${value / 1000} L`;
  return `${value} ${unit === 'pcs' ? (value === 1 ? 'pc' : 'pcs') : unit}`;
}

export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function formatOrderNumber(seq: number): string {
  return `JAN-${String(seq).padStart(6, '0')}`;
}
