import type { BeanSummary, BrewRecord, Scores, Trend } from './types';
import { SCORE_DIMENSIONS } from './types';

export function round1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(10, Math.max(0, value));
}

export function autoTotal(scores: Scores): number {
  const sum = SCORE_DIMENSIONS.reduce((acc, dimension) => acc + clampScore(scores[dimension]), 0);
  return round1(sum / SCORE_DIMENSIONS.length);
}

export function totalOf(record: Pick<BrewRecord, 'scores' | 'manualTotal'>): number {
  if (record.manualTotal !== null && Number.isFinite(record.manualTotal)) {
    return round1(clampScore(record.manualTotal));
  }
  return autoTotal(record.scores);
}

export function chronological(records: BrewRecord[]): BrewRecord[] {
  return [...records].sort((a, b) => {
    const byDate = a.brewedAt.localeCompare(b.brewedAt);
    if (byDate !== 0) return byDate;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function trendOf(records: BrewRecord[]): Trend {
  const recent = chronological(records).slice(-3);
  if (recent.length < 2) return 'flat';
  const first = totalOf(recent[0]);
  const last = totalOf(recent[recent.length - 1]);
  const diff = last - first;
  if (diff > 0.1 + 1e-9) return 'up';
  if (diff < -0.1 - 1e-9) return 'down';
  return 'flat';
}

export function summarizeBean(beanId: string, records: BrewRecord[]): BeanSummary {
  const own = chronological(records.filter((record) => record.beanId === beanId));
  if (own.length === 0) {
    return {
      beanId,
      recordCount: 0,
      averageTotal: null,
      dimensionAverages: null,
      latestBrewedAt: null,
      recentTotals: [],
      trend: 'flat',
    };
  }

  const totals = own.map(totalOf);
  const averageTotal = round1(totals.reduce((sum, value) => sum + value, 0) / totals.length);
  const dimensionAverages = Object.fromEntries(
    SCORE_DIMENSIONS.map((dimension) => [
      dimension,
      round1(own.reduce((sum, record) => sum + clampScore(record.scores[dimension]), 0) / own.length),
    ]),
  ) as Scores;

  return {
    beanId,
    recordCount: own.length,
    averageTotal,
    dimensionAverages,
    latestBrewedAt: own[own.length - 1].brewedAt,
    recentTotals: own.slice(-3).map(totalOf),
    trend: trendOf(own),
  };
}
