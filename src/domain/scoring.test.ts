import { describe, expect, it } from 'vitest';
import { autoTotal, summarizeBean, totalOf, trendOf } from './scoring';
import type { BrewRecord, Scores } from './types';

function scores(value: number): Scores {
  return { 酸质: value, 甜感: value, 苦: value, Body: value, 余韵: value, 平衡: value };
}

function record(
  partial: Partial<BrewRecord> & { id: string; beanId: string; brewedAt: string },
): BrewRecord {
  return {
    doseG: 15,
    waterMl: 240,
    ratio: 16,
    waterTempC: 92,
    grindSetting: '6.0',
    grinderId: null,
    dripperId: null,
    filterPaperId: null,
    pours: [],
    totalTimeSec: 150,
    kettleId: null,
    scaleId: null,
    notes: '',
    aromaDry: '',
    aromaWet: '',
    flavorMidTemp: '',
    flavorLowTemp: '',
    flavorTags: [],
    scores: scores(5),
    manualTotal: null,
    freeText: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...partial,
  };
}

describe('autoTotal', () => {
  it('averages the six dimensions', () => {
    expect(autoTotal(scores(8))).toBe(8);
    expect(autoTotal({ 酸质: 10, 甜感: 0, 苦: 10, Body: 0, 余韵: 10, 平衡: 0 })).toBe(5);
  });

  it('rounds to one decimal place', () => {
    expect(autoTotal({ 酸质: 7, 甜感: 8, 苦: 7, Body: 8, 余韵: 7, 平衡: 8 })).toBe(7.5);
    expect(autoTotal({ 酸质: 8.5, 甜感: 8, 苦: 8, Body: 8, 余韵: 8, 平衡: 8 })).toBe(8.1);
  });
});

describe('totalOf', () => {
  it('uses the six-dimension mean when no manual override exists', () => {
    expect(totalOf(record({ id: 'a', beanId: 'b', brewedAt: '2026-01-01', scores: scores(7.5) }))).toBe(7.5);
  });

  it('keeps a manual override even when dimensions differ', () => {
    const value = totalOf(
      record({ id: 'a', beanId: 'b', brewedAt: '2026-01-01', scores: scores(2), manualTotal: 9.2 }),
    );
    expect(value).toBe(9.2);
  });

  it('clamps scores to the 0 to 10 scale', () => {
    const value = totalOf(
      record({ id: 'a', beanId: 'b', brewedAt: '2026-01-01', scores: scores(12), manualTotal: null }),
    );
    expect(value).toBe(10);
  });
});

describe('trendOf', () => {
  it('is flat with fewer than two records', () => {
    expect(trendOf([])).toBe('flat');
    expect(trendOf([record({ id: 'a', beanId: 'b', brewedAt: '2026-01-01' })])).toBe('flat');
  });

  it('reads the newest against the oldest of the last three records', () => {
    const records = [
      record({ id: 'a', beanId: 'b', brewedAt: '2026-01-01', scores: scores(6) }),
      record({ id: 'b', beanId: 'b', brewedAt: '2026-01-02', scores: scores(7) }),
      record({ id: 'c', beanId: 'b', brewedAt: '2026-01-03', scores: scores(8) }),
    ];
    expect(trendOf(records)).toBe('up');
  });

  it('marks a drop', () => {
    const records = [
      record({ id: 'a', beanId: 'b', brewedAt: '2026-01-01', scores: scores(8) }),
      record({ id: 'b', beanId: 'b', brewedAt: '2026-01-02', scores: scores(6) }),
    ];
    expect(trendOf(records)).toBe('down');
  });

  it('treats a difference within a tenth as flat', () => {
    const records = [
      record({ id: 'a', beanId: 'b', brewedAt: '2026-01-01', scores: scores(7) }),
      record({ id: 'b', beanId: 'b', brewedAt: '2026-01-02', scores: scores(7.1) }),
    ];
    expect(trendOf(records)).toBe('flat');
  });

  it('ignores records older than the recent three', () => {
    const records = [
      record({ id: 'a', beanId: 'b', brewedAt: '2026-01-01', scores: scores(2) }),
      record({ id: 'b', beanId: 'b', brewedAt: '2026-01-02', scores: scores(7) }),
      record({ id: 'c', beanId: 'b', brewedAt: '2026-01-03', scores: scores(8) }),
      record({ id: 'd', beanId: 'b', brewedAt: '2026-01-04', scores: scores(9) }),
    ];
    expect(trendOf(records)).toBe('up');
  });
});

describe('summarizeBean', () => {
  it('returns empty values when the bean has no records', () => {
    const summary = summarizeBean('bean', []);
    expect(summary.recordCount).toBe(0);
    expect(summary.averageTotal).toBeNull();
    expect(summary.dimensionAverages).toBeNull();
    expect(summary.latestBrewedAt).toBeNull();
    expect(summary.recentTotals).toEqual([]);
  });

  it('aggregates one record', () => {
    const summary = summarizeBean('bean', [
      record({ id: 'a', beanId: 'bean', brewedAt: '2026-01-03', scores: scores(7) }),
    ]);
    expect(summary.recordCount).toBe(1);
    expect(summary.averageTotal).toBe(7);
    expect(summary.dimensionAverages?.酸质).toBe(7);
    expect(summary.latestBrewedAt).toBe('2026-01-03');
    expect(summary.recentTotals).toEqual([7]);
    expect(summary.trend).toBe('flat');
  });

  it('averages totals and dimensions across records, including manual overrides', () => {
    const summary = summarizeBean('bean', [
      record({ id: 'a', beanId: 'bean', brewedAt: '2026-01-01', scores: scores(6) }),
      record({ id: 'b', beanId: 'bean', brewedAt: '2026-01-02', scores: scores(7), manualTotal: 8 }),
      record({ id: 'c', beanId: 'bean', brewedAt: '2026-01-03', scores: scores(8) }),
    ]);
    expect(summary.recordCount).toBe(3);
    expect(summary.averageTotal).toBe(7.3);
    expect(summary.dimensionAverages).toEqual(scores(7));
    expect(summary.latestBrewedAt).toBe('2026-01-03');
    expect(summary.recentTotals).toEqual([6, 8, 8]);
    expect(summary.trend).toBe('up');
  });

  it('keeps only the three most recent totals', () => {
    const summary = summarizeBean('bean', [
      record({ id: 'a', beanId: 'bean', brewedAt: '2026-01-01', scores: scores(5) }),
      record({ id: 'b', beanId: 'bean', brewedAt: '2026-01-02', scores: scores(6) }),
      record({ id: 'c', beanId: 'bean', brewedAt: '2026-01-03', scores: scores(7) }),
      record({ id: 'd', beanId: 'bean', brewedAt: '2026-01-04', scores: scores(8) }),
    ]);
    expect(summary.recentTotals).toEqual([6, 7, 8]);
  });

  it('ignores records from other beans', () => {
    const summary = summarizeBean('bean', [
      record({ id: 'a', beanId: 'bean', brewedAt: '2026-01-01', scores: scores(7) }),
      record({ id: 'b', beanId: 'other', brewedAt: '2026-01-02', scores: scores(2) }),
    ]);
    expect(summary.recordCount).toBe(1);
    expect(summary.averageTotal).toBe(7);
  });
});
