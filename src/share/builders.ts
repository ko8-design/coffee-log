import type { Bean, BrewRecord } from '../domain/types';
import { summarizeBean, totalOf } from '../domain/scoring';
import { formatClock, restDays, todayISO } from '../domain/format';
import type { PosterPayload, PosterStat } from './poster';

function dottedDate(iso: string): string {
  return iso ? iso.slice(0, 10).replace(/-/g, '.') : '';
}

function shortDate(iso: string): string {
  if (!iso) return '—';
  const [, month, day] = iso.slice(0, 10).split('-');
  return month && day ? `${month}.${day}` : '—';
}

function serialOf(id: string): string {
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 41 + id.charCodeAt(index)) % 1000;
  }
  return String(hash).padStart(3, '0');
}

function newestFirst(records: BrewRecord[]): BrewRecord[] {
  return [...records].sort((a, b) => {
    const byDate = b.brewedAt.localeCompare(a.brewedAt);
    return byDate !== 0 ? byDate : b.createdAt.localeCompare(a.createdAt);
  });
}

function topFlavors(records: BrewRecord[], limit: number): string[] {
  const counts = new Map<string, number>();
  records.forEach((record) => {
    record.flavorTags.forEach((tag) => {
      const clean = tag.trim();
      if (clean) counts.set(clean, (counts.get(clean) ?? 0) + 1);
    });
  });
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag]) => tag);
}

function noteOf(record: BrewRecord | undefined): string {
  if (!record) return '';
  const parts: string[] = [];
  if (record.aromaDry.trim()) parts.push(`干香 ${record.aromaDry.trim()}`);
  if (record.flavorMidTemp.trim()) parts.push(`中温 ${record.flavorMidTemp.trim()}`);
  return parts.join(' · ');
}

function statsOf(bean: Bean, count: number): PosterStat[] {
  const days = restDays(bean.roastDate, todayISO());
  return [
    { label: '烘焙', value: shortDate(bean.roastDate) },
    { label: '养豆', value: days === null ? '—' : `${days} 天` },
    { label: '海拔', value: bean.altitudeM === null ? '—' : `${bean.altitudeM} m` },
    { label: '冲煮', value: `${count} 次` },
  ];
}

export function buildBeanPoster(bean: Bean, records: BrewRecord[]): PosterPayload {
  const own = newestFirst(records.filter((record) => record.beanId === bean.id));
  const summary = summarizeBean(bean.id, records);
  const latest = own[0];

  return {
    kind: 'bean',
    bean: {
      name: bean.name,
      roaster: bean.roaster,
      country: bean.country,
      region: bean.region,
      altitudeM: bean.altitudeM,
      variety: bean.variety,
      process: bean.process,
      roastLevel: bean.roastLevel,
      status: bean.status,
      photo: bean.photo,
    },
    flavors: topFlavors(own, 6),
    flavorNote: noteOf(latest),
    note: bean.notes.trim(),
    scores: summary.dimensionAverages,
    total: summary.averageTotal,
    recordCount: summary.recordCount,
    scoreCaption: `六维均值 · 共 ${summary.recordCount} 次冲煮`,
    stats: statsOf(bean, summary.recordCount),
    date: dottedDate(latest?.brewedAt ?? bean.roastDate ?? bean.purchasedDate) || dottedDate(todayISO()),
    serial: serialOf(bean.id),
  };
}

export function buildBrewPoster(bean: Bean | undefined, record: BrewRecord): PosterPayload {
  return {
    kind: 'brew',
    bean: {
      name: bean?.name ?? '未命名豆子',
      roaster: bean?.roaster ?? '',
      country: bean?.country ?? '',
      region: bean?.region ?? '',
      altitudeM: bean?.altitudeM ?? null,
      variety: bean?.variety ?? '',
      process: bean?.process ?? '',
      roastLevel: bean?.roastLevel ?? '中',
      status: bean?.status ?? '养豆中',
      photo: bean?.photo,
    },
    flavors: record.flavorTags.map((tag) => tag.trim()).filter(Boolean).slice(0, 6),
    flavorNote: noteOf(record),
    note: record.freeText.trim() || record.notes.trim(),
    scores: record.scores,
    total: totalOf(record),
    recordCount: 1,
    scoreCaption: record.manualTotal === null ? '六维均值 · 本次冲煮' : '手动总分 · 本次冲煮',
    stats: [
      { label: '粉量', value: `${record.doseG} g` },
      { label: '水量', value: `${record.waterMl} ml` },
      { label: '水温', value: `${record.waterTempC} °C` },
      { label: '时长', value: formatClock(record.totalTimeSec) },
    ],
    date: dottedDate(record.brewedAt) || dottedDate(todayISO()),
    serial: serialOf(record.id),
  };
}

export function posterFilename(payload: PosterPayload): string {
  const name = payload.bean.name.replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  return `咖啡小计-${name || '豆卡'}-${payload.date}.png`;
}
