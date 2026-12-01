import { describe, expect, it } from 'vitest';
import {
  altitudeBand,
  filterRecords,
  filterScoreRows,
  inRange,
  sortScoreRows,
  type BeanScoreRow,
  type ScoreFilters,
  type RecordFilters,
} from './filters';
import { summarizeBean } from './scoring';
import type { Bean, BrewRecord, Scores } from './types';

function scores(value: number): Scores {
  return { 酸质: value, 甜感: value, 苦: value, Body: value, 余韵: value, 平衡: value };
}

function bean(partial: Partial<Bean> & { id: string }): Bean {
  return {
    name: '测试豆',
    roaster: '测试烘焙',
    country: '埃塞俄比亚',
    region: '耶加雪菲',
    altitudeM: 2000,
    variety: 'Heirloom',
    process: '水洗',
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

function record(partial: Partial<BrewRecord> & { id: string; beanId: string; brewedAt: string }): BrewRecord {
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

function recordFilters(overrides: Partial<RecordFilters> = {}): RecordFilters {
  return { beanId: 'all', from: '', to: '', minScore: '', maxScore: '', ...overrides };
}

function scoreFilters(overrides: Partial<ScoreFilters> = {}): ScoreFilters {
  return {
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
    ...overrides,
  };
}

describe('inRange', () => {
  it('treats empty bounds as open', () => {
    expect(inRange('2026-01-01', '', '')).toBe(true);
  });

  it('includes both bounds', () => {
    expect(inRange('2026-01-01', '2026-01-01', '2026-01-31')).toBe(true);
    expect(inRange('2026-01-31', '2026-01-01', '2026-01-31')).toBe(true);
  });

  it('excludes dates outside the range', () => {
    expect(inRange('2025-12-31', '2026-01-01', '')).toBe(false);
    expect(inRange('2026-02-01', '', '2026-01-31')).toBe(false);
  });
});

describe('altitudeBand', () => {
  it('maps boundaries to bands', () => {
    expect(altitudeBand(1199)).toBe('1200 米以下');
    expect(altitudeBand(1200)).toBe('1200-1500 米');
    expect(altitudeBand(1499)).toBe('1200-1500 米');
    expect(altitudeBand(1500)).toBe('1500-1800 米');
    expect(altitudeBand(1800)).toBe('1800-2100 米');
    expect(altitudeBand(2100)).toBe('2100 米以上');
  });

  it('returns empty for unknown altitude', () => {
    expect(altitudeBand(null)).toBe('');
  });
});

describe('filterRecords', () => {
  const records = [
    record({ id: 'a', beanId: 'bean-1', brewedAt: '2026-01-01', scores: scores(6) }),
    record({ id: 'b', beanId: 'bean-2', brewedAt: '2026-01-03', scores: scores(9), manualTotal: null }),
    record({ id: 'c', beanId: 'bean-1', brewedAt: '2026-01-05', scores: scores(7) }),
  ];

  it('keeps everything by default and sorts newest first', () => {
    expect(filterRecords(records, recordFilters()).map((item) => item.id)).toEqual(['c', 'b', 'a']);
  });

  it('filters by bean', () => {
    expect(filterRecords(records, recordFilters({ beanId: 'bean-1' })).map((item) => item.id)).toEqual([
      'c',
      'a',
    ]);
  });

  it('filters by date range', () => {
    expect(
      filterRecords(records, recordFilters({ from: '2026-01-02', to: '2026-01-04' })).map((item) => item.id),
    ).toEqual(['b']);
  });

  it('filters by total score range', () => {
    expect(filterRecords(records, recordFilters({ minScore: '8' })).map((item) => item.id)).toEqual(['b']);
    expect(filterRecords(records, recordFilters({ maxScore: '6.5' })).map((item) => item.id)).toEqual(['a']);
  });

  it('combines filters', () => {
    expect(
      filterRecords(records, recordFilters({ beanId: 'bean-1', from: '2026-01-02' })).map((item) => item.id),
    ).toEqual(['c']);
  });
});

describe('filterScoreRows', () => {
  const beanA = bean({ id: 'a', country: '埃塞俄比亚', process: '水洗', altitudeM: 2000 });
  const beanB = bean({
    id: 'b',
    country: '哥伦比亚',
    process: '日晒',
    altitudeM: 1500,
    variety: 'Caturra',
    roaster: '另一家',
    roastDate: '2026-02-01',
  });

  const rows: BeanScoreRow[] = [
    {
      bean: beanA,
      summary: summarizeBean('a', [
        record({ id: 'a1', beanId: 'a', brewedAt: '2026-01-01', scores: scores(7) }),
        record({ id: 'a2', beanId: 'a', brewedAt: '2026-01-02', scores: scores(9) }),
      ]),
    },
    {
      bean: beanB,
      summary: summarizeBean('b', [
        record({ id: 'b1', beanId: 'b', brewedAt: '2026-01-03', scores: scores(6) }),
      ]),
    },
  ];

  const ids = (list: BeanScoreRow[]): string[] => list.map((row) => row.bean.id);

  it('filters by common fields', () => {
    expect(ids(filterScoreRows(rows, scoreFilters({ country: '埃塞俄比亚' })))).toEqual(['a']);
    expect(ids(filterScoreRows(rows, scoreFilters({ process: '日晒' })))).toEqual(['b']);
    expect(ids(filterScoreRows(rows, scoreFilters({ variety: 'Caturra' })))).toEqual(['b']);
  });

  it('filters by altitude band and roast date', () => {
    expect(ids(filterScoreRows(rows, scoreFilters({ altitude: '1800-2100 米' })))).toEqual(['a']);
    expect(ids(filterScoreRows(rows, scoreFilters({ roastFrom: '2026-01-15' })))).toEqual(['b']);
  });

  it('filters by average score and record count', () => {
    expect(ids(filterScoreRows(rows, scoreFilters({ minScore: '8' })))).toEqual(['a']);
    expect(ids(filterScoreRows(rows, scoreFilters({ minCount: '2' })))).toEqual(['a']);
    expect(ids(filterScoreRows(rows, scoreFilters({ minCount: '3' })))).toEqual([]);
  });
});

describe('sortScoreRows', () => {
  const rows: BeanScoreRow[] = [
    {
      bean: bean({ id: 'a' }),
      summary: summarizeBean('a', [
        record({ id: 'a1', beanId: 'a', brewedAt: '2026-01-01', scores: scores(8) }),
        record({ id: 'a2', beanId: 'a', brewedAt: '2026-01-02', scores: scores(8) }),
      ]),
    },
    {
      bean: bean({ id: 'b' }),
      summary: summarizeBean('b', [
        record({ id: 'b1', beanId: 'b', brewedAt: '2026-01-10', scores: scores(7) }),
      ]),
    },
    {
      bean: bean({ id: 'c' }),
      summary: summarizeBean('c', [
        record({ id: 'c1', beanId: 'c', brewedAt: '2026-01-05', scores: scores(9) }),
      ]),
    },
  ];

  it('sorts by average by default', () => {
    expect(sortScoreRows(rows, 'average').map((row) => row.bean.id)).toEqual(['c', 'a', 'b']);
  });

  it('sorts by record count', () => {
    expect(sortScoreRows(rows, 'count').map((row) => row.bean.id)).toEqual(['a', 'c', 'b']);
  });

  it('sorts by latest record date', () => {
    expect(sortScoreRows(rows, 'latest').map((row) => row.bean.id)).toEqual(['b', 'c', 'a']);
  });
});
