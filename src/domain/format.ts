import type { BrewRecord } from './types';

export function todayISO(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function restDays(roastDate: string, today = todayISO()): number | null {
  if (!roastDate) return null;
  const start = new Date(`${roastDate}T00:00:00`);
  const end = new Date(`${today}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 86400000));
}

export function paramSummary(
  record: Pick<BrewRecord, 'doseG' | 'waterMl' | 'ratio' | 'waterTempC' | 'grindSetting'>,
): string {
  const parts = [`${record.doseG}g`, `${record.waterMl}ml`, `1:${record.ratio}`, `${record.waterTempC}°C`];
  if (record.grindSetting.trim()) parts.push(`研磨 ${record.grindSetting}`);
  return parts.join('　');
}

export function formatDate(iso: string): string {
  if (!iso) return '';
  const [year, month, day] = iso.split('-');
  if (!year || !month || !day) return iso;
  return `${Number(month)} 月 ${Number(day)} 日`;
}

export function formatFullDate(iso: string): string {
  if (!iso) return '';
  const [year, month, day] = iso.split('-');
  if (!year || !month || !day) return iso;
  return `${year} 年 ${Number(month)} 月 ${Number(day)} 日`;
}

export function formatScore(value: number): string {
  return value.toFixed(1);
}

export function ratioWater(doseG: number, ratio: number): number {
  if (!(doseG > 0) || !(ratio > 0)) return 0;
  return Math.round(doseG * ratio);
}

export function ratioOf(doseG: number, waterMl: number): number {
  if (!(doseG > 0) || !(waterMl > 0)) return 0;
  return Math.round((waterMl / doseG) * 10) / 10;
}

export function formatDuration(totalSeconds: number): string {
  if (!(totalSeconds > 0)) return '—';
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.round(totalSeconds % 60);
  if (minutes === 0) return `${seconds} 秒`;
  return `${minutes} 分 ${String(seconds).padStart(2, '0')} 秒`;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
