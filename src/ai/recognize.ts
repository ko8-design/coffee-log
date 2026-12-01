import { ROAST_LEVELS, type RoastLevel } from '../domain/types';

const API_URL = 'https://api.agnes-ai.cn/v1/chat/completions';
const AI_STORAGE_KEY = 'coffee-log.ai.v1';
const MAX_EDGE = 1280;
const JPEG_QUALITY = 0.82;

export const DEFAULT_MODEL = 'agnes-2.5-flash';

export interface BeanExtract {
  name: string;
  roaster: string;
  country: string;
  region: string;
  altitudeM: number | null;
  variety: string;
  process: string;
  roastLevel: RoastLevel | null;
}

export type RecognizeFailure = 'missing-key' | 'auth' | 'network' | 'http' | 'parse';

const REQUEST_TIMEOUT_MS = 45_000;

export type RecognizeResult =
  | { ok: true; data: BeanExtract }
  | { ok: false; error: RecognizeFailure; detail?: string };

const PROMPT = `你是咖啡豆包装信息识别助手。请看这张咖啡豆袋或豆罐的照片，只返回一个 JSON 对象，不要输出任何其他文字。
字段要求：
- name：豆子名称或批次名
- roaster：烘焙商名称
- country：产地国家，用中文，例如"埃塞俄比亚"
- region：产区
- altitudeM：海拔，整数（米）
- variety：品种
- process：处理法
- roastLevel：只能是 极浅、浅、中浅、中、中深、深 之一
照片里没有或看不清的字段填空字符串，altitudeM 和 roastLevel 填 null。`;

export function loadAiKey(): string {
  try {
    const raw = localStorage.getItem(AI_STORAGE_KEY);
    if (!raw) return '';
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && typeof (parsed as { key?: unknown }).key === 'string') {
      return (parsed as { key: string }).key;
    }
    return '';
  } catch {
    return '';
  }
}

export function saveAiKey(key: string): void {
  localStorage.setItem(AI_STORAGE_KEY, JSON.stringify({ key, model: DEFAULT_MODEL }));
}

export function clearAiKey(): void {
  localStorage.removeItem(AI_STORAGE_KEY);
}

/** Downscale through canvas so the photo never leaves the device larger than needed. */
async function loadDrawable(file: File): Promise<{ source: ImageBitmap | HTMLImageElement; release: () => void }> {
  try {
    const bitmap = await createImageBitmap(file);
    return { source: bitmap, release: () => bitmap.close() };
  } catch {
    // HEIC and other formats Safari decodes through <img> but not createImageBitmap.
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    }
    return { source: image, release: () => URL.revokeObjectURL(url) };
  }
}

async function toJpegBase64(file: File): Promise<string> {
  const { source, release } = await loadDrawable(file);
  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(source.width, source.height));
    const width = Math.max(1, Math.round(source.width * scale));
    const height = Math.max(1, Math.round(source.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas 不可用');
    context.drawImage(source, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    return dataUrl.slice(dataUrl.indexOf(',') + 1);
  } finally {
    release();
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function asAltitude(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value.trim()) : NaN;
  if (!Number.isFinite(parsed)) return null;
  const metres = Math.round(parsed);
  return metres >= 0 && metres <= 4000 ? metres : null;
}

function asRoastLevel(value: unknown): RoastLevel | null {
  const text = asText(value);
  return (ROAST_LEVELS as readonly string[]).includes(text) ? (text as RoastLevel) : null;
}

/**
 * Parse a model reply into a BeanExtract. Slicing from the first "{" to the
 * last "}" also covers replies wrapped in fenced code blocks.
 */
export function parseExtractReply(text: string): RecognizeResult {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) {
    return { ok: false, error: 'parse', detail: '回复里没有 JSON。' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.slice(start, end + 1));
  } catch (error) {
    return { ok: false, error: 'parse', detail: error instanceof Error ? error.message : String(error) };
  }
  if (!isRecord(parsed)) {
    return { ok: false, error: 'parse', detail: '回复不是 JSON 对象。' };
  }
  return {
    ok: true,
    data: {
      name: asText(parsed.name),
      roaster: asText(parsed.roaster),
      country: asText(parsed.country),
      region: asText(parsed.region),
      altitudeM: asAltitude(parsed.altitudeM),
      variety: asText(parsed.variety),
      process: asText(parsed.process),
      roastLevel: asRoastLevel(parsed.roastLevel),
    },
  };
}

export async function recognizeBeanPhoto(
  file: File,
  key: string,
  signal?: AbortSignal,
): Promise<RecognizeResult> {
  if (key.trim() === '') {
    return { ok: false, error: 'missing-key' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const forwardAbort = () => controller.abort();
  signal?.addEventListener('abort', forwardAbort);

  try {
    const base64 = await toJpegBase64(file);
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      signal: controller.signal,
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: PROMPT },
              { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64}` } },
            ],
          },
        ],
      }),
    });
    if (response.status === 401 || response.status === 403) {
      return { ok: false, error: 'auth', detail: 'Key 无效' };
    }
    if (!response.ok) {
      return { ok: false, error: 'http', detail: `HTTP ${response.status}` };
    }
    const payload: unknown = await response.json();
    const text = replyText(payload);
    return parseExtractReply(text);
  } catch (error) {
    return { ok: false, error: 'network', detail: error instanceof Error ? error.message : String(error) };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', forwardAbort);
  }
}

function replyText(payload: unknown): string {
  if (!isRecord(payload)) return '';
  const choices = payload.choices;
  const first = Array.isArray(choices) && isRecord(choices[0]) ? choices[0].message : undefined;
  if (!isRecord(first)) return '';
  const content: unknown = first.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((part) => (isRecord(part) && typeof part.text === 'string' ? part.text : '')).join('');
  }
  return '';
}

export interface FillableBeanFields {
  name: string;
  roaster: string;
  country: string;
  region: string;
  altitude: string;
  variety: string;
  process: string;
  roastLevel: RoastLevel;
}

export interface AppliedExtract {
  form: FillableBeanFields;
  filled: string[];
  kept: string[];
}

const TEXT_FIELDS: ReadonlyArray<{
  extractKey: 'name' | 'roaster' | 'country' | 'region' | 'variety' | 'process';
  formKey: 'name' | 'roaster' | 'country' | 'region' | 'variety' | 'process';
  label: string;
}> = [
  { extractKey: 'name', formKey: 'name', label: '名称' },
  { extractKey: 'roaster', formKey: 'roaster', label: '烘焙商' },
  { extractKey: 'country', formKey: 'country', label: '国家' },
  { extractKey: 'region', formKey: 'region', label: '产区' },
  { extractKey: 'variety', formKey: 'variety', label: '品种' },
  { extractKey: 'process', formKey: 'process', label: '处理法' },
];

/** Fill only fields that are still empty in the form; never overwrite user input. */
export function applyExtract(
  form: FillableBeanFields,
  extract: BeanExtract,
  options: { fillRoastLevel?: boolean } = {},
): AppliedExtract {
  const next: FillableBeanFields = { ...form };
  const filled: string[] = [];
  const kept: string[] = [];

  for (const field of TEXT_FIELDS) {
    const value = extract[field.extractKey];
    if (value === '') continue;
    if (next[field.formKey].trim() === '') {
      next[field.formKey] = value;
      filled.push(field.label);
    } else {
      kept.push(field.label);
    }
  }

  if (extract.altitudeM !== null) {
    if (next.altitude.trim() === '') {
      next.altitude = String(extract.altitudeM);
      filled.push('海拔');
    } else {
      kept.push('海拔');
    }
  }

  if (extract.roastLevel !== null && extract.roastLevel !== next.roastLevel) {
    if (options.fillRoastLevel) {
      next.roastLevel = extract.roastLevel;
      filled.push('烘焙度');
    } else {
      kept.push('烘焙度');
    }
  }

  return { form: next, filled, kept };
}
