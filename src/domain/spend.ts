import type { Bean } from './types';

export interface MonthSpend {
  month: string;
  label: string;
  total: number;
  count: number;
  weightG: number;
}

export function monthOf(iso: string): string | null {
  const match = /^(\d{4})-(\d{2})/.exec(iso);
  return match ? `${match[1]}-${match[2]}` : null;
}

export function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const index = year * 12 + (monthNumber - 1) + delta;
  const nextYear = Math.floor(index / 12);
  const nextMonth = ((index % 12) + 12) % 12;
  return `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}`;
}

export function monthlySpend(beans: Bean[], endMonth: string, months = 6): MonthSpend[] {
  const buckets = new Map<string, MonthSpend>();
  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const month = shiftMonth(endMonth, -offset);
    buckets.set(month, {
      month,
      label: `${Number(month.slice(5))}月`,
      total: 0,
      count: 0,
      weightG: 0,
    });
  }

  for (const bean of beans) {
    if (bean.price === null) continue;
    const month = monthOf(bean.purchasedDate);
    const bucket = month ? buckets.get(month) : undefined;
    if (!bucket) continue;
    bucket.total += bean.price;
    bucket.count += 1;
    bucket.weightG += bean.weightG ?? 0;
  }

  return [...buckets.values()];
}

export function formatYuan(value: number): string {
  return value.toLocaleString('zh-CN', { maximumFractionDigits: 0 });
}
