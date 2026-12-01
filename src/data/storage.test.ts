import { describe, expect, it } from 'vitest';
import { parseImport, serializeData } from './storage';
import type { Bean, BrewRecord, CoffeeData, Equipment, Scores } from '../domain/types';

const scores: Scores = { 酸质: 7, 甜感: 7, 苦: 7, Body: 7, 余韵: 7, 平衡: 7 };

const bean: Bean = {
  id: 'bean-1',
  name: '耶加雪菲',
  roaster: '测试烘焙',
  country: '埃塞俄比亚',
  region: '耶加雪菲',
  altitudeM: 2000,
  variety: 'Heirloom',
  process: '水洗',
  roastLevel: '极浅',
  roastDate: '2026-01-01',
  purchasedDate: '2026-01-03',
  price: 98,
  weightG: 200,
  status: '养豆中',
  notes: '',
  photo: '',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const record: BrewRecord = {
  id: 'record-1',
  beanId: 'bean-1',
  brewedAt: '2026-01-05',
  doseG: 15,
  waterMl: 240,
  ratio: 16,
  waterTempC: 92,
  grindSetting: '6.0',
  grinderId: null,
  dripperId: null,
  filterPaperId: null,
  pours: [{ waterMl: 40, atSec: 30 }],
  totalTimeSec: 150,
  kettleId: null,
  scaleId: null,
  notes: '',
  aromaDry: '花香',
  aromaWet: '柑橘',
  flavorMidTemp: '蜂蜜',
  flavorLowTemp: '红茶',
  flavorTags: ['柑橘'],
  scores,
  manualTotal: null,
  freeText: '',
  createdAt: '2026-01-05T00:00:00.000Z',
  updatedAt: '2026-01-05T00:00:00.000Z',
};

const equipment: Equipment = {
  id: 'equip-1',
  category: '磨豆机',
  brand: 'Comandante',
  model: 'C40',
  purchasedDate: '2025-01-01',
  isDefault: true,
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
};

const data: CoffeeData = { beans: [bean], records: [record], equipment: [equipment] };

describe('parseImport', () => {
  it('rounds trips exported data', () => {
    const result = parseImport(serializeData(data));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toEqual(data);
  });

  it('accepts a bare data object', () => {
    const result = parseImport(JSON.stringify(data));
    expect(result.ok).toBe(true);
  });

  it('rejects invalid JSON', () => {
    const result = parseImport('{not json');
    expect(result.ok).toBe(false);
  });

  it('rejects data without lists', () => {
    const result = parseImport(JSON.stringify({ data: { beans: [] } }));
    expect(result.ok).toBe(false);
  });

  it('rejects records without score dimensions', () => {
    const broken = { ...record, scores: { 酸质: 7 } };
    const result = parseImport(JSON.stringify({ beans: [bean], records: [broken], equipment: [] }));
    expect(result.ok).toBe(false);
  });

  it('rejects unknown equipment categories', () => {
    const broken = { ...equipment, category: '勺子' };
    const result = parseImport(JSON.stringify({ beans: [], records: [], equipment: [broken] }));
    expect(result.ok).toBe(false);
  });

  it('rejects beans with unknown roast levels', () => {
    const broken = { ...bean, roastLevel: '黑' };
    const result = parseImport(JSON.stringify({ beans: [broken], records: [], equipment: [] }));
    expect(result.ok).toBe(false);
  });

  it('defaults a missing or invalid bean photo to empty', () => {
    const noPhoto: Record<string, unknown> = { ...bean };
    delete noPhoto.photo;
    const badPhoto = { ...bean, photo: 123 };
    const result = parseImport(JSON.stringify({ beans: [noPhoto, badPhoto], records: [], equipment: [] }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.beans[0].photo).toBe('');
    expect(result.value.beans[1].photo).toBe('');
  });
});

describe('legacy data', () => {
  it('migrates beans, equipment, and records from the previous shape', () => {
    const legacyBean: Record<string, unknown> = { ...bean };
    delete legacyBean.weightG;
    delete legacyBean.photo;

    const legacyEquipment: Record<string, unknown> = {
      ...equipment,
      id: 'equip-legacy',
      category: '杯',
    };

    const legacyRecord: Record<string, unknown> = {
      ...record,
      id: 'record-legacy',
      cupId: 'equip-legacy',
      dripper: 'V60',
      filterPaper: '漂白',
    };
    delete legacyRecord.dripperId;
    delete legacyRecord.filterPaperId;
    delete legacyRecord.flavorMidTemp;
    delete legacyRecord.flavorLowTemp;

    const result = parseImport(
      JSON.stringify({ beans: [legacyBean], records: [legacyRecord], equipment: [legacyEquipment] }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.beans[0].weightG).toBeNull();
    expect(result.value.beans[0].photo).toBe('');
    expect(result.value.equipment[0].category).toBe('滤杯');
    expect(result.value.records[0].dripperId).toBe('equip-legacy');
    expect(result.value.records[0].filterPaperId).toBeNull();
    expect(result.value.records[0].flavorMidTemp).toBe('');
    expect(result.value.records[0].flavorLowTemp).toBe('');
  });

  it('keeps filter references through a new export', () => {
    const dripper: Equipment = { ...equipment, id: 'equip-dripper', category: '滤杯' };
    const paper: Equipment = { ...equipment, id: 'equip-paper', category: '滤纸' };
    const nextRecord: BrewRecord = {
      ...record,
      dripperId: 'equip-dripper',
      filterPaperId: 'equip-paper',
    };

    const result = parseImport(
      serializeData({ beans: [bean], records: [nextRecord], equipment: [dripper, paper] }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.records[0].dripperId).toBe('equip-dripper');
    expect(result.value.records[0].filterPaperId).toBe('equip-paper');
  });
});
