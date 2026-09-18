export interface MonthKey {
  year: number;
  month: number;
}

export function currentMonthKey(): MonthKey {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

export function monthKeyFromDate(date: Date): MonthKey {
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function shiftMonth(key: MonthKey, delta: number): MonthKey {
  const date = new Date(key.year, key.month + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function compareMonth(a: MonthKey, b: MonthKey): number {
  if (a.year !== b.year) return a.year - b.year;
  return a.month - b.month;
}

export function isSameMonth(a: MonthKey, b: MonthKey): boolean {
  return a.year === b.year && a.month === b.month;
}

export function monthKeyString(key: MonthKey): string {
  return `${key.year}-${String(key.month + 1).padStart(2, '0')}`;
}

export function monthRange(key: MonthKey): { start: string; end: string } {
  const start = new Date(key.year, key.month, 1);
  const end = new Date(key.year, key.month + 1, 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function yearRange(year: number): { start: string; end: string } {
  return {
    start: new Date(year, 0, 1).toISOString(),
    end: new Date(year + 1, 0, 1).toISOString(),
  };
}

export function monthLabel(key: MonthKey, opts: { short?: boolean } = {}): string {
  const date = new Date(key.year, key.month, 1);
  const label = new Intl.DateTimeFormat('es-ES', {
    month: opts.short ? 'short' : 'long',
    year: opts.short ? undefined : 'numeric',
  }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function shortMonthLabel(month: number): string {
  const date = new Date(2024, month, 1);
  const label = new Intl.DateTimeFormat('es-ES', { month: 'short' }).format(date);
  return label.replace('.', '').charAt(0).toUpperCase() + label.replace('.', '').slice(1);
}

export function monthsOfYear(year: number): MonthKey[] {
  return Array.from({ length: 12 }, (_, month) => ({ year, month }));
}

export function isInMonth(iso: string, key: MonthKey): boolean {
  const date = new Date(iso);
  return date.getFullYear() === key.year && date.getMonth() === key.month;
}

export function isFutureMonth(key: MonthKey, reference: MonthKey = currentMonthKey()): boolean {
  return compareMonth(key, reference) > 0;
}
