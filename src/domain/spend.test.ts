import { describe, expect, it } from 'vitest';
import { formatYuan, monthlySpend, monthOf, shiftMonth } from './spend';
import type { Bean } from './types';

function bean(partial: Partial<Bean> & { id: string }): Bean {
  return {
    name: '测试豆',
    roaster: '测试烘焙',
    country: '埃塞俄比亚',
    region: '',
    altitudeM: null,
    variety: '',
    process: '',
    roastLevel: '浅',
    roastDate: '2026-01-01',
    purchasedDate: '2026-01-02',
    price: null,
    weightG: null,
    status: '养豆中',
    notes: '',
    photo: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...partial,
  };
}

describe('monthOf', () => {
  it('takes the year and month from an iso date', () => {
    expect(monthOf('2026-12-02')).toBe('2026-12');
  });

  it('returns null for an empty or malformed date', () => {
    expect(monthOf('')).toBeNull();
    expect(monthOf('2026')).toBeNull();
  });
});

describe('shiftMonth', () => {
  it('walks back across a year boundary', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2025-12', 1)).toBe('2026-01');
  });

  it('walks forward past december', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-11', 3)).toBe('2027-02');
  });
});

describe('monthlySpend', () => {
  it('sums prices by purchase month', () => {
    const series = monthlySpend(
      [
        bean({ id: 'a', purchasedDate: '2026-12-01', price: 108 }),
        bean({ id: 'b', purchasedDate: '2026-12-20', price: 92 }),
        bean({ id: 'c', purchasedDate: '2026-11-05', price: 80 }),
      ],
      '2026-12',
      3,
    );

    expect(series.map((entry) => entry.month)).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(series[2]).toMatchObject({ total: 200, count: 2, label: '12月' });
    expect(series[1]).toMatchObject({ total: 80, count: 1 });
    expect(series[0]).toMatchObject({ total: 0, count: 0 });
  });

  it('skips beans without a price or outside the window', () => {
    const series = monthlySpend(
      [
        bean({ id: 'a', purchasedDate: '2026-12-01', price: null }),
        bean({ id: 'b', purchasedDate: '2025-01-01', price: 300 }),
        bean({ id: 'c', purchasedDate: '', price: 50 }),
      ],
      '2026-12',
      2,
    );

    expect(series.every((entry) => entry.total === 0)).toBe(true);
  });

  it('keeps the window ordered oldest to newest', () => {
    const series = monthlySpend([], '2026-03', 6);
    expect(series.map((entry) => entry.month)).toEqual([
      '2025-10',
      '2025-11',
      '2025-12',
      '2026-01',
      '2026-02',
      '2026-03',
    ]);
  });
});

describe('formatYuan', () => {
  it('adds thousands separators and drops cents', () => {
    expect(formatYuan(1280)).toBe('1,280');
    expect(formatYuan(99.6)).toBe('100');
  });
});
