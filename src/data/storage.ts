import {
  BEAN_STATUSES,
  EQUIPMENT_CATEGORIES,
  ROAST_LEVELS,
  SCORE_DIMENSIONS,
  type Bean,
  type BrewRecord,
  type CoffeeData,
  type Equipment,
} from '../domain/types';

export const STORAGE_KEY = 'coffee-log.v1';
export const APP_VERSION = '0.2.0';

export function emptyData(): CoffeeData {
  return { beans: [], records: [], equipment: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isBean(value: unknown): value is Bean {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string' || typeof value.name !== 'string') return false;
  if (typeof value.roastLevel !== 'string' || !(ROAST_LEVELS as readonly string[]).includes(value.roastLevel)) {
    return false;
  }
  if (typeof value.status !== 'string' || !(BEAN_STATUSES as readonly string[]).includes(value.status)) {
    return false;
  }
  if (value.weightG !== null && typeof value.weightG !== 'number') return false;
  return true;
}

function isBrewRecord(value: unknown): value is BrewRecord {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string' || typeof value.beanId !== 'string') return false;
  if (!isRecord(value.scores)) return false;
  const scores = value.scores;
  if (!SCORE_DIMENSIONS.every((dimension) => typeof scores[dimension] === 'number')) return false;
  if (!Array.isArray(value.pours)) return false;
  if (!isStringArray(value.flavorTags)) return false;
  if (value.dripperId !== null && typeof value.dripperId !== 'string') return false;
  if (value.filterPaperId !== null && typeof value.filterPaperId !== 'string') return false;
  if (typeof value.flavorMidTemp !== 'string' || typeof value.flavorLowTemp !== 'string') return false;
  return true;
}

function isEquipment(value: unknown): value is Equipment {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string') return false;
  if (typeof value.category !== 'string' || !(EQUIPMENT_CATEGORIES as readonly string[]).includes(value.category)) {
    return false;
  }
  return true;
}

export type ImportResult = { ok: true; value: CoffeeData } | { ok: false; error: string };

function asNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asNullableString(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

function normalizeBean(value: unknown): unknown {
  if (!isRecord(value)) return value;
  return {
    ...value,
    weightG: asNullableNumber(value.weightG),
    photo: typeof value.photo === 'string' && value.photo.startsWith('data:image/') ? value.photo : '',
  };
}

function normalizeEquipment(value: unknown): unknown {
  if (!isRecord(value)) return value;
  const category = value.category === '杯' ? '滤杯' : value.category;
  return { ...value, category };
}

function normalizeRecord(value: unknown): unknown {
  if (!isRecord(value)) return value;
  const rest: Record<string, unknown> = { ...value };
  const legacyCupId = value.cupId;
  delete rest.cupId;
  delete rest.dripper;
  delete rest.filterPaper;
  return {
    ...rest,
    dripperId: asNullableString(value.dripperId) ?? asNullableString(legacyCupId),
    filterPaperId: asNullableString(value.filterPaperId),
    flavorMidTemp: typeof value.flavorMidTemp === 'string' ? value.flavorMidTemp : '',
    flavorLowTemp: typeof value.flavorLowTemp === 'string' ? value.flavorLowTemp : '',
  };
}

export function parseImport(text: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: '文件不是有效的 JSON。' };
  }

  const root = isRecord(parsed) && 'data' in parsed ? parsed.data : parsed;
  if (!isRecord(root)) return { ok: false, error: '找不到数据对象。' };

  const { beans, records, equipment } = root;
  if (!Array.isArray(beans) || !Array.isArray(records) || !Array.isArray(equipment)) {
    return { ok: false, error: '缺少 beans、records 或 equipment 列表。' };
  }

  const normalizedBeans = beans.map(normalizeBean);
  const normalizedRecords = records.map(normalizeRecord);
  const normalizedEquipment = equipment.map(normalizeEquipment);

  if (!normalizedBeans.every(isBean)) return { ok: false, error: '豆子数据不完整。' };
  if (!normalizedRecords.every(isBrewRecord)) return { ok: false, error: '冲煮记录数据不完整。' };
  if (!normalizedEquipment.every(isEquipment)) return { ok: false, error: '器材数据不完整。' };

  return {
    ok: true,
    value: {
      beans: normalizedBeans as Bean[],
      records: normalizedRecords as BrewRecord[],
      equipment: normalizedEquipment as Equipment[],
    },
  };
}

export interface LoadResult {
  data: CoffeeData;
  error: string | null;
}

export function loadData(): LoadResult {
  if (typeof localStorage === 'undefined') return { data: emptyData(), error: null };

  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return { data: emptyData(), error: '浏览器禁止读取本地存储，数据无法保存。' };
  }

  if (!raw) return { data: emptyData(), error: null };

  const result = parseImport(raw);
  if (!result.ok) {
    return {
      data: emptyData(),
      error: `本地数据无法读取：${result.error} 可在设置中导入备份或清空数据。`,
    };
  }
  return { data: result.value, error: null };
}

export function saveData(data: CoffeeData): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ version: 1, savedAt: new Date().toISOString(), data }),
  );
}

export function clearStoredData(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function serializeData(data: CoffeeData): string {
  return JSON.stringify(
    { app: '咖啡小计', version: 2, exportedAt: new Date().toISOString(), data },
    null,
    2,
  );
}
