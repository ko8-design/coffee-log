export const ROAST_LEVELS = ['极浅', '浅', '中浅', '中', '中深', '深'] as const;
export type RoastLevel = (typeof ROAST_LEVELS)[number];

export const BEAN_STATUSES = ['养豆中', '最佳赏味', '已喝完'] as const;
export type BeanStatus = (typeof BEAN_STATUSES)[number];

export const EQUIPMENT_CATEGORIES = ['磨豆机', '壶', '秤', '滤杯', '滤纸'] as const;
export type EquipmentCategory = (typeof EQUIPMENT_CATEGORIES)[number];

export const SCORE_DIMENSIONS = ['酸质', '甜感', '苦', 'Body', '余韵', '平衡'] as const;
export type ScoreDimension = (typeof SCORE_DIMENSIONS)[number];
export type Scores = Record<ScoreDimension, number>;

export type Trend = 'up' | 'down' | 'flat';

export interface Bean {
  id: string;
  name: string;
  roaster: string;
  country: string;
  region: string;
  altitudeM: number | null;
  variety: string;
  process: string;
  roastLevel: RoastLevel;
  roastDate: string;
  purchasedDate: string;
  price: number | null;
  weightG: number | null;
  status: BeanStatus;
  notes: string;
  /** JPEG data URL (`data:image/jpeg;base64,…`), '' when the bean has no photo. */
  photo: string;
  createdAt: string;
  updatedAt: string;
}

export type BeanInput = Omit<Bean, 'id' | 'createdAt' | 'updatedAt'>;

export interface PourSegment {
  waterMl: number;
  atSec: number;
}

export interface BrewRecord {
  id: string;
  beanId: string;
  brewedAt: string;
  doseG: number;
  waterMl: number;
  ratio: number;
  waterTempC: number;
  grindSetting: string;
  grinderId: string | null;
  dripperId: string | null;
  filterPaperId: string | null;
  pours: PourSegment[];
  totalTimeSec: number;
  kettleId: string | null;
  scaleId: string | null;
  notes: string;
  aromaDry: string;
  aromaWet: string;
  flavorMidTemp: string;
  flavorLowTemp: string;
  flavorTags: string[];
  scores: Scores;
  manualTotal: number | null;
  freeText: string;
  createdAt: string;
  updatedAt: string;
}

export type BrewInput = Omit<BrewRecord, 'id' | 'createdAt' | 'updatedAt'>;

export interface Equipment {
  id: string;
  category: EquipmentCategory;
  brand: string;
  model: string;
  purchasedDate: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export type EquipmentInput = Omit<Equipment, 'id' | 'createdAt' | 'updatedAt'>;

export interface BeanSummary {
  beanId: string;
  recordCount: number;
  averageTotal: number | null;
  dimensionAverages: Scores | null;
  latestBrewedAt: string | null;
  recentTotals: number[];
  trend: Trend;
}

export interface CoffeeData {
  beans: Bean[];
  records: BrewRecord[];
  equipment: Equipment[];
}
