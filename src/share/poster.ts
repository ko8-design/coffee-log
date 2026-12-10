import type { BeanStatus, RoastLevel, Scores } from '../domain/types';
import { beanPhoto, photoUrl } from '../components/photos';
import { countryEmoji } from '../components/flags';
import { LAND, MAP_WIDTH, ORIGIN_COORDS } from '../components/world';
import { countryKey } from '../components/flags';

export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1440;

const C = {
  paper: '#181118',
  surface: '#231722',
  ink: '#eeeef0',
  inkSoft: '#f4d4f4',
  muted: '#b5b2bc',
  hairline: '#3c393f',
  hairlineSoft: 'rgba(73, 71, 78, 0.8)',
  accent: '#d6409f',
  peak: '#bde56c',
  resting: '#baa7ff',
  done: '#b5b2bc',
  tealDeep: '#29371d',
};

function fillBox(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

const SERIF = "'Iowan Old Style', 'Palatino', 'Songti SC', 'STSong', Georgia, serif";
const SANS = "-apple-system, 'PingFang SC', 'Hiragino Sans GB', 'Segoe UI', system-ui, sans-serif";
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

const MARGIN = 72;
const RIGHT = 1080 - MARGIN;
const CONTENT_W = 1080 - MARGIN * 2;

const STATUS_COLOR: Record<BeanStatus, string> = {
  养豆中: C.resting,
  最佳赏味: C.peak,
  已喝完: C.done,
};

export interface PosterBean {
  name: string;
  roaster: string;
  country: string;
  region: string;
  altitudeM: number | null;
  variety: string;
  process: string;
  roastLevel: RoastLevel;
  status: BeanStatus;
  photo?: string;
}

export interface PosterStat {
  label: string;
  value: string;
}

export interface PosterPayload {
  kind: 'bean' | 'brew';
  bean: PosterBean;
  flavors: string[];
  flavorNote: string;
  note: string;
  scores: Scores | null;
  total: number | null;
  recordCount: number;
  scoreCaption: string;
  stats: PosterStat[];
  date: string;
  serial: string;
}

type Ctx = CanvasRenderingContext2D;

function loadPhoto(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function drawCover(ctx: Ctx, image: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / image.width, h / image.height);
  const drawW = image.width * scale;
  const drawH = image.height * scale;
  ctx.drawImage(image, x + (w - drawW) / 2, y + (h - drawH) / 2, drawW, drawH);
}

function text(
  ctx: Ctx,
  value: string,
  x: number,
  y: number,
  opts: {
    size: number;
    color: string;
    family?: string;
    weight?: number;
    align?: CanvasTextAlign;
    spacing?: number;
  },
) {
  ctx.font = `${opts.weight ?? 600} ${opts.size}px ${opts.family ?? SANS}`;
  ctx.fillStyle = opts.color;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = 'top';
  if (opts.spacing) {
    const spacing = opts.spacing;
    let cursor = x;
    if (opts.align === 'right') {
      const total = [...value].reduce((sum, char) => sum + ctx.measureText(char).width + spacing, 0);
      cursor = x - (total - spacing);
    }
    for (const char of value) {
      ctx.fillText(char, cursor, y);
      cursor += ctx.measureText(char).width + spacing;
    }
  } else {
    ctx.fillText(value, x, y);
  }
  ctx.textAlign = 'left';
}

function measure(ctx: Ctx, value: string, size: number, weight = 600, family = SANS) {
  ctx.font = `${weight} ${size}px ${family}`;
  return ctx.measureText(value).width;
}

function fitText(ctx: Ctx, value: string, maxWidth: number, size: number, weight = 600, family = SANS) {
  if (measure(ctx, value, size, weight, family) <= maxWidth) return value;
  let cut = value;
  while (cut.length > 1 && measure(ctx, `${cut}…`, size, weight, family) > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}…`;
}

function tokensOf(value: string) {
  return value.match(/[A-Za-z0-9@&'’.\-+/]+|\s+|[\s\S]/gu) ?? [];
}

function wrapBalanced(ctx: Ctx, value: string, maxWidth: number, size: number, weight: number) {
  const tokens = tokensOf(value);
  ctx.font = `${weight} ${size}px ${SERIF}`;
  let best: { lines: string[]; score: number } | null = null;
  for (let index = 1; index < tokens.length; index += 1) {
    const first = tokens.slice(0, index).join('').trimEnd();
    const second = tokens.slice(index).join('').trimStart();
    if (!first || !second) continue;
    const firstWidth = ctx.measureText(first).width;
    const secondWidth = ctx.measureText(second).width;
    if (firstWidth > maxWidth) break;
    if (secondWidth > maxWidth) continue;
    const breaksWord = !/\s$/.test(tokens.slice(0, index).join('')) && /^[A-Za-z0-9]/.test(tokens[index]);
    const score = Math.max(firstWidth, secondWidth) + (breaksWord ? 60 : 0);
    if (!best || score < best.score) best = { lines: [first, second], score };
  }
  if (best) return best.lines;
  const lines = [''];
  for (const token of tokens) {
    const candidate = lines[lines.length - 1] + token;
    if (lines[lines.length - 1] && ctx.measureText(candidate).width > maxWidth) {
      lines.push(token.trimStart());
    } else {
      lines[lines.length - 1] = candidate;
    }
  }
  return lines.slice(0, 2);
}

function fitName(ctx: Ctx, value: string, maxWidth: number) {
  for (const size of [64, 56, 48]) {
    if (measure(ctx, value, size, 600, SERIF) <= maxWidth) return { lines: [value], size };
  }
  return { lines: wrapBalanced(ctx, value, maxWidth, 64, 600), size: 64 };
}

function chip(
  ctx: Ctx,
  label: string,
  x: number,
  y: number,
  height: number,
  color: string,
  size: number,
) {
  const pad = Math.round(size * 0.85);
  const width = pad * 2 + measure(ctx, label, size, 600);
  ctx.strokeStyle = C.hairline;
  ctx.lineWidth = 1.5;
  ctx.fillStyle = C.surface;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, height / 2);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, x + pad, y + (height - size) / 2 - 2, { size, color, weight: 600 });
  return width;
}

function chipWidth(ctx: Ctx, label: string, size: number) {
  return Math.round(size * 1.7) + measure(ctx, label, size, 600);
}

function rule(ctx: Ctx, y: number) {
  ctx.strokeStyle = C.hairlineSoft;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(MARGIN, y);
  ctx.lineTo(RIGHT, y);
  ctx.stroke();
}

function gradBar(ctx: Ctx, x: number, y: number, w: number, h: number) {
  const gradient = ctx.createLinearGradient(x, y, x + w, y);
  gradient.addColorStop(0, '#a84885');
  gradient.addColorStop(0.55, '#d6409f');
  gradient.addColorStop(1, '#ff8dcc');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(w, 8), h, h / 2);
  ctx.fill();
}

function halftoneCluster(ctx: Ctx, x: number, y: number, color: string) {
  ctx.fillStyle = color;
  for (let row = 0; row < 4; row += 1) {
    const count = 9 - row;
    for (let col = 0; col < count; col += 1) {
      ctx.beginPath();
      ctx.arc(x + col * 12, y + row * 12, 2.6 - row * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function dotMap(ctx: Ctx, x: number, y: number, w: number, h: number, country: string) {
  const cropTop = 7;
  const cropRows = 14;
  const scale = Math.min(w / MAP_WIDTH, h / cropRows);
  const mapW = MAP_WIDTH * scale;
  const mapH = cropRows * scale;
  const offsetX = x + (w - mapW) / 2;
  const offsetY = y + (h - mapH) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(offsetX - 2, offsetY - 2, mapW + 4, mapH + 4);
  ctx.clip();
  ctx.fillStyle = 'rgba(238, 238, 240, 0.38)';
  for (const [lx, ly, lw, lh] of LAND) {
    const top = Math.max(ly, cropTop);
    const bottom = Math.min(ly + lh, cropTop + cropRows);
    if (bottom <= top) continue;
    for (let dy = 0.75; dy < bottom - top; dy += 1.5) {
      for (let dx = 0.75; dx < lw; dx += 1.5) {
        const px = offsetX + (lx + dx) * scale;
        const py = offsetY + (top - cropTop + dy) * scale;
        if (py > offsetY + mapH) continue;
        ctx.beginPath();
        ctx.arc(px, py, scale * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  [10.5, 18.5].forEach((latitude) => {
    ctx.strokeStyle = C.hairlineSoft;
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(offsetX, offsetY + (latitude - cropTop) * scale);
    ctx.lineTo(offsetX + mapW, offsetY + (latitude - cropTop) * scale);
    ctx.stroke();
    ctx.setLineDash([]);
  });
  const key = countryKey(country);
  const coords = key ? ORIGIN_COORDS[key] : undefined;
  if (coords) {
    const [px, py] = coords;
    const cx = offsetX + px * scale;
    const cy = offsetY + (py - cropTop) * scale;
    ctx.strokeStyle = 'rgba(255, 141, 204, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, scale * 2.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = C.accent;
    ctx.beginPath();
    ctx.arc(cx, cy, scale * 1.05, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function grainPattern(ctx: Ctx): CanvasPattern | null {
  const tile = document.createElement('canvas');
  tile.width = 120;
  tile.height = 120;
  const tileCtx = tile.getContext('2d');
  if (!tileCtx) return null;
  const imageData = tileCtx.createImageData(120, 120);
  for (let i = 0; i < imageData.data.length; i += 4) {
    const value = 92 + Math.random() * 26;
    imageData.data[i] = value;
    imageData.data[i + 1] = value - 6;
    imageData.data[i + 2] = value - 14;
    imageData.data[i + 3] = Math.random() * 16;
  }
  tileCtx.putImageData(imageData, 0, 0);
  return ctx.createPattern(tile, 'repeat');
}

export async function drawPoster(canvas: HTMLCanvasElement, payload: PosterPayload) {
  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const [artImage, beanImage] = await Promise.all([
    loadPhoto(payload.bean.photo || photoUrl('poster-art.jpg')),
    loadPhoto(beanPhoto(payload.bean.roastLevel)),
  ]);
  const hero = artImage ?? beanImage;

  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);
  const grain = grainPattern(ctx);
  if (grain) {
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);
  }

  const { bean } = payload;

  /* 页眉 */
  text(ctx, `COFFEE JOURNAL · NO.${payload.serial}`, MARGIN, 76, {
    size: 20,
    color: C.muted,
    family: MONO,
    spacing: 4,
  });
  text(ctx, payload.date, RIGHT, 76, { size: 22, color: C.muted, family: MONO, align: 'right' });
  gradBar(ctx, MARGIN, 126, CONTENT_W, 3);

  /* 主视觉：弥散色衬块 + 插画 + 半调网点 */
  const photoTop = 164;
  const photoH = 372;
  if (hero) {
    fillBox(ctx, MARGIN + 16, photoTop + 16, CONTENT_W, photoH, C.tealDeep);
    ctx.save();
    ctx.beginPath();
    ctx.rect(MARGIN, photoTop, CONTENT_W, photoH);
    ctx.clip();
    drawCover(ctx, hero, MARGIN, photoTop, CONTENT_W, photoH);
    ctx.restore();
    halftoneCluster(ctx, RIGHT - 118, photoTop + 18, 'rgba(255, 255, 255, 0.82)');
  } else {
    const fallback = ctx.createLinearGradient(MARGIN, photoTop, RIGHT, photoTop + photoH);
    fallback.addColorStop(0, '#a84885');
    fallback.addColorStop(1, '#ff8dcc');
    ctx.fillStyle = fallback;
    ctx.fillRect(MARGIN, photoTop, CONTENT_W, photoH);
  }
  const captionY = photoTop + photoH + 20;

  /* 产地行 + 烘焙度 */
  const flag = bean.country ? countryEmoji(bean.country) : '🌍';
  text(ctx, `${flag} ${bean.country || '未知产地'}`, MARGIN, captionY, {
    size: 30,
    color: C.ink,
    family: SERIF,
  });
  const countryWidth = measure(ctx, `${flag} ${bean.country || '未知产地'}`, 30, 600, SERIF);
  if (bean.region) {
    text(ctx, fitText(ctx, bean.region, 420, 24, 600), MARGIN + countryWidth + 18, captionY + 6, {
      size: 24,
      color: C.muted,
      weight: 500,
    });
  }
  text(ctx, `${bean.roastLevel}烘焙`, RIGHT, captionY + 8, {
    size: 20,
    color: C.muted,
    family: MONO,
    align: 'right',
  });

  /* 豆名 */
  const name = fitName(ctx, bean.name || '未命名豆子', CONTENT_W);
  const lineHeight = name.size + 14;
  const nameTop = captionY + 50;
  const nameBottom = nameTop + name.lines.length * lineHeight;

  name.lines.forEach((line, index) => {
    let display = line;
    if (index === name.lines.length - 1 && measure(ctx, line, name.size, 600, SERIF) > CONTENT_W) {
      display = fitText(ctx, line, CONTENT_W, name.size, 600, SERIF);
    }
    text(ctx, display, MARGIN, nameTop + index * lineHeight, {
      size: name.size,
      color: C.ink,
      family: SERIF,
      weight: 600,
    });
  });
  gradBar(
    ctx,
    MARGIN,
    nameBottom - 8,
    Math.min(
      CONTENT_W,
      Math.max(measure(ctx, name.lines[name.lines.length - 1], name.size, 600, SERIF) + 24, 120),
    ),
    7,
  );

  /* 徽标行 */
  const chipsTop = nameBottom + 14;
  const chips: Array<{ label: string; color: string }> = [
    { label: bean.status, color: STATUS_COLOR[bean.status] ?? C.muted },
    { label: bean.roastLevel, color: C.inkSoft },
  ];
  if (bean.process) chips.push({ label: bean.process, color: C.inkSoft });
  if (bean.variety) chips.push({ label: bean.variety, color: C.inkSoft });
  let chipX = MARGIN;
  for (const item of chips) {
    const width = chipWidth(ctx, item.label, 21);
    if (chipX + width > RIGHT) break;
    chipX += chip(ctx, item.label, chipX, chipsTop, 40, item.color, 21) + 10;
  }

  /* 分隔 */
  const scoresTop = chipsTop + 56;
  rule(ctx, scoresTop - 22);

  /* 评分带 */
  if (payload.scores && payload.total !== null) {
    text(ctx, payload.scoreCaption, MARGIN, scoresTop, { size: 20, color: C.muted, family: MONO });
    text(ctx, (payload.total ?? 0).toFixed(1), MARGIN, scoresTop + 36, {
      size: 96,
      color: C.ink,
      family: SERIF,
      weight: 600,
    });
    const rows = ['酸质', '甜感', '苦', 'Body', '余韵', '平衡'] as const;
    const barsLeft = 430;
    const rowH = 26;
    const barsTop = scoresTop + 6;
    rows.forEach((dimension, index) => {
      const value = payload.scores ? payload.scores[dimension] : 0;
      const rowY = barsTop + index * rowH;
      text(ctx, dimension, barsLeft, rowY - 3, { size: 19, color: C.inkSoft, weight: 500 });
      const trackW = 380;
      const trackY = rowY + 4;
      ctx.fillStyle = C.hairlineSoft;
      ctx.beginPath();
      ctx.roundRect(barsLeft + 90, trackY, trackW, 6, 3);
      ctx.fill();
      ctx.fillStyle = C.accent;
      ctx.beginPath();
      ctx.roundRect(barsLeft + 90, trackY, Math.max(8, (trackW * Math.min(10, Math.max(0, value))) / 10), 6, 3);
      ctx.fill();
      text(ctx, value.toFixed(1), RIGHT, rowY - 4, {
        size: 21,
        color: C.ink,
        family: MONO,
        align: 'right',
      });
    });
  } else {
    text(ctx, '豆子档案', MARGIN, scoresTop, { size: 20, color: C.muted, family: MONO, spacing: 4 });
    text(ctx, '还没有冲煮评分，先把生豆信息记下来', MARGIN, scoresTop + 34, {
      size: 26,
      color: C.inkSoft,
      weight: 500,
    });
    const items = [
      { label: '海拔', value: bean.altitudeM === null ? '—' : `${bean.altitudeM} m` },
      { label: '品种', value: bean.variety || '—' },
      { label: '处理法', value: bean.process || '—' },
      { label: '烘焙度', value: bean.roastLevel },
    ];
    items.forEach((item, index) => {
      const x = MARGIN + (index % 2) * 460;
      const y = scoresTop + 84 + Math.floor(index / 2) * 68;
      text(ctx, item.label, x, y, { size: 19, color: C.muted, family: MONO });
      text(ctx, fitText(ctx, item.value, 400, 30, 600, SERIF), x, y + 28, {
        size: 30,
        color: C.ink,
        family: SERIF,
      });
    });
  }

  /* 风味带 */
  const hasScores = Boolean(payload.scores && payload.total !== null);
  const flavorTop = scoresTop + (hasScores ? 192 : 252);
  rule(ctx, flavorTop - 22);
  text(ctx, '风味', MARGIN, flavorTop, { size: 20, color: C.muted, family: MONO, spacing: 6 });
  if (payload.flavorNote) {
    text(ctx, fitText(ctx, payload.flavorNote, 560, 20, 500), RIGHT, flavorTop + 2, {
      size: 20,
      color: C.muted,
      align: 'right',
    });
  }
  if (payload.flavors.length === 0) {
    text(ctx, fitText(ctx, payload.note || '还没有风味记录', CONTENT_W, 24, 500), MARGIN, flavorTop + 40, {
      size: 24,
      color: C.inkSoft,
      weight: 500,
    });
  } else {
    let cursor = MARGIN;
    payload.flavors.forEach((tag) => {
      const width = chipWidth(ctx, tag, 22);
      if (cursor + width > RIGHT) return;
      cursor += chip(ctx, tag, cursor, flavorTop + 36, 42, C.inkSoft, 22) + 10;
    });
  }

  /* 产地地图带 */
  const mapTop = flavorTop + 96;
  rule(ctx, mapTop - 22);
  dotMap(ctx, MARGIN, mapTop, 560, 128, bean.country);
  const mapTextX = MARGIN + 600;
  text(ctx, '产地', mapTextX, mapTop + 4, { size: 18, color: C.muted, family: MONO, spacing: 6 });
  text(ctx, fitText(ctx, bean.country || '未知产地', 280, 34, 600, SERIF), mapTextX, mapTop + 32, {
    size: 34,
    color: C.ink,
    family: SERIF,
  });
  if (bean.region) {
    text(ctx, fitText(ctx, bean.region, 280, 22, 500), mapTextX, mapTop + 78, {
      size: 22,
      color: C.muted,
      weight: 500,
    });
  }

  /* 页脚 */
  const footerTop = mapTop + 128 + 30;
  rule(ctx, footerTop - 24);
  payload.stats.slice(0, 4).forEach((stat, index) => {
    const x = MARGIN + index * 210;
    text(ctx, stat.label, x, footerTop, { size: 18, color: C.muted, family: MONO });
    text(ctx, fitText(ctx, stat.value, 190, 30, 600, SERIF), x, footerTop + 26, {
      size: 30,
      color: C.ink,
      family: SERIF,
    });
  });
  text(ctx, '咖啡小计 · 本地手冲笔记', RIGHT, footerTop + 12, {
    size: 20,
    color: C.muted,
    family: SANS,
    weight: 500,
    align: 'right',
  });

  /* 底部收边 */
  gradBar(ctx, 0, POSTER_HEIGHT - 12, POSTER_WIDTH, 12);
}
