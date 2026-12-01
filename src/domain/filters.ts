import type { Bean, BeanSummary, BrewRecord } from './types';
import { totalOf } from './scoring';

export interface RecordFilters {
  beanId: string;
  from: string;
  to: string;
  minScore: string;
  maxScore: string;
}

export const EMPTY_RECORD_FILTERS: RecordFilters = {
  beanId: 'all',
  from: '',
  to: '',
  minScore: '',
  maxScore: '',
};

export function inRange(value: string, from: string, to: string): boolean {
  if (from && value < from) return false;
  if (to && value > to) return false;
  return true;
}

function parseOptionalNumber(value: string): number | null {
  if (value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function withinScore(value: number, min: string, max: string): boolean {
  const minValue = parseOptionalNumber(min);
  const maxValue = parseOptionalNumber(max);
  if (minValue !== null && value < minValue) return false;
  if (maxValue !== null && value > maxValue) return false;
  return true;
}

export function sortRecordsNewestFirst(records: BrewRecord[]): BrewRecord[] {
  return [...records].sort((a, b) => {
    const byDate = b.brewedAt.localeCompare(a.brewedAt);
    if (byDate !== 0) return byDate;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function filterRecords(records: BrewRecord[], filters: RecordFilters): BrewRecord[] {
  return sortRecordsNewestFirst(
    records.filter((record) => {
      if (filters.beanId !== 'all' && record.beanId !== filters.beanId) return false;
      if (!inRange(record.brewedAt, filters.from, filters.to)) return false;
      return withinScore(totalOf(record), filters.minScore, filters.maxScore);
    }),
  );
}

export const ALTITUDE_BANDS = [
  '1200 米以下',
  '1200-1500 米',
  '1500-1800 米',
  '1800-2100 米',
  '2100 米以上',
] as const;

export type AltitudeBand = (typeof ALTITUDE_BANDS)[number];

export function altitudeBand(altitudeM: number | null): AltitudeBand | '' {
  if (altitudeM === null || !Number.isFinite(altitudeM)) return '';
  if (altitudeM < 1200) return '1200 米以下';
  if (altitudeM < 1500) return '1200-1500 米';
  if (altitudeM < 1800) return '1500-1800 米';
  if (altitudeM < 2100) return '1800-2100 米';
  return '2100 米以上';
}

export interface ScoreFilters {
  country: string;
  process: string;
  variety: string;
  region: string;
  altitude: string;
  roastLevel: string;
  roaster: string;
  roastFrom: string;
  roastTo: string;
  minScore: string;
  maxScore: string;
  minCount: string;
}

export const EMPTY_SCORE_FILTERS: ScoreFilters = {
  country: '',
  process: '',
  variety: '',
  region: '',
  altitude: '',
  roastLevel: '',
  roaster: '',
  roastFrom: '',
  roastTo: '',
  minScore: '',
  maxScore: '',
  minCount: '',
};

export interface BeanScoreRow {
  bean: Bean;
  summary: BeanSummary;
}

export function filterScoreRows(rows: BeanScoreRow[], filters: ScoreFilters): BeanScoreRow[] {
  const minCount = parseOptionalNumber(filters.minCount) ?? 0;

  return rows.filter(({ bean, summary }) => {
    if (filters.country && bean.country !== filters.country) return false;
    if (filters.process && bean.process !== filters.process) return false;
    if (filters.variety && bean.variety !== filters.variety) return false;
    if (filters.region && bean.region !== filters.region) return false;
    if (filters.altitude && altitudeBand(bean.altitudeM) !== filters.altitude) return false;
    if (filters.roastLevel && bean.roastLevel !== filters.roastLevel) return false;
    if (filters.roaster && bean.roaster !== filters.roaster) return false;
    if (!inRange(bean.roastDate, filters.roastFrom, filters.roastTo)) return false;
    if (summary.averageTotal !== null && !withinScore(summary.averageTotal, filters.minScore, filters.maxScore)) {
      return false;
    }
    if (summary.recordCount < minCount) return false;
    return true;
  });
}

export type ScoreSort = 'average' | 'count' | 'latest';

function averageCompare(a: BeanScoreRow, b: BeanScoreRow): number {
  return (b.summary.averageTotal ?? -1) - (a.summary.averageTotal ?? -1);
}

export function sortScoreRows(rows: BeanScoreRow[], sort: ScoreSort): BeanScoreRow[] {
  const copy = [...rows];
  copy.sort((a, b) => {
    if (sort === 'count') {
      return b.summary.recordCount - a.summary.recordCount || averageCompare(a, b);
    }
    if (sort === 'latest') {
      const byLatest = (b.summary.latestBrewedAt ?? '').localeCompare(a.summary.latestBrewedAt ?? '');
      return byLatest !== 0 ? byLatest : averageCompare(a, b);
    }
    return averageCompare(a, b);
  });
  return copy;
}

export function uniqueValues(values: string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter((value) => value !== ''))].sort((a, b) =>
    a.localeCompare(b, 'zh-CN'),
  );
}
