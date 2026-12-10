import { useEffect } from 'react';

// 把 Glisse 的玻璃材质铺到页面上的信息框：圆角矩形按到边的距离场生成位移图，
// Chromium 用 backdrop-filter 引用它，让边缘的背景向内折出透镜感。
// 只处理顶层信息框（避免嵌套的 backdrop-filter），按尺寸缓存形状。

const SELECTOR = [
  '.bean-stack',
  '.record-stack',
  '.score-stack',
  '.filter-panel',
  '.filter-more',
  '.segmented',
  '.spend-panel',
  '.equip-feature',
  '.equip-arch-block',
  '.equip-pill',
  '.equip-grid-card',
  '.form-section',
  '.info-card',
  '.summary-strip',
  '.bean-fact',
].join(',');

const DENSITY = 0.5;
const SCALE = 18;

const NS = 'http://www.w3.org/2000/svg';

function enabled(): boolean {
  return /Chrom(?:e|ium)\//.test(navigator.userAgent);
}

let root: SVGElement | null = null;
const shapes = new Map<string, string>();

function defs(): SVGElement {
  if (root && root.isConnected) return root.querySelector('defs')!;
  root = document.createElementNS(NS, 'svg');
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('class', 'liquid-defs');
  const element = document.createElementNS(NS, 'defs');
  root.appendChild(element);
  document.body.appendChild(root);
  return element;
}

function mapFor(width: number, height: number, radius: number): string {
  const columns = Math.max(1, Math.round(width * DENSITY));
  const rows = Math.max(1, Math.round(height * DENSITY));
  const canvas = document.createElement('canvas');
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext('2d');
  if (!context) return '';

  const image = context.createImageData(columns, rows);
  const data = image.data;
  const band = Math.min(24, 0.35 * Math.min(width, height));
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const corner = Math.min(radius, halfWidth, halfHeight);

  for (let row = 0; row < rows; row++) {
    const y = (row + 0.5) / DENSITY;
    const dy = Math.abs(y - halfHeight);
    const qy = dy - (halfHeight - corner);
    for (let column = 0; column < columns; column++) {
      const x = (column + 0.5) / DENSITY;
      const dx = Math.abs(x - halfWidth);
      const qx = dx - (halfWidth - corner);
      const outside =
        Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - corner;
      const depth = -outside;
      const at = (row * columns + column) * 4;
      data[at] = 128;
      data[at + 1] = 128;
      data[at + 2] = 128;
      data[at + 3] = 255;
      if (depth <= 0 || depth >= band) continue;
      let nx = 0;
      let ny = 0;
      if (qx > 0 && qy > 0) {
        const length = Math.hypot(qx, qy) || 1;
        nx = (-Math.sign(x - halfWidth) * qx) / length;
        ny = (-Math.sign(y - halfHeight) * qy) / length;
      } else if (qx > 0) {
        nx = -Math.sign(x - halfWidth);
      } else {
        ny = -Math.sign(y - halfHeight);
      }
      const pull = (1 - depth / band) ** 2;
      data[at] = 128 + nx * pull * 127;
      data[at + 1] = 128 + ny * pull * 127;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

function filterFor(width: number, height: number, radius: number): string {
  const key = `${width}x${height}x${radius}`;
  const existing = shapes.get(key);
  if (existing) return existing;
  const name = `liquid-shape-${shapes.size}`;
  const filter = document.createElementNS(NS, 'filter');
  filter.setAttribute('id', name);
  filter.setAttribute('filterUnits', 'userSpaceOnUse');
  filter.setAttribute('primitiveUnits', 'userSpaceOnUse');
  filter.setAttribute('x', '0');
  filter.setAttribute('y', '0');
  filter.setAttribute('width', String(width));
  filter.setAttribute('height', String(height));
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  const image = document.createElementNS(NS, 'feImage');
  image.setAttribute('href', mapFor(width, height, radius));
  image.setAttribute('x', '0');
  image.setAttribute('y', '0');
  image.setAttribute('width', String(width));
  image.setAttribute('height', String(height));
  image.setAttribute('preserveAspectRatio', 'none');
  image.setAttribute('result', 'bend');
  const displace = document.createElementNS(NS, 'feDisplacementMap');
  displace.setAttribute('in', 'SourceGraphic');
  displace.setAttribute('in2', 'bend');
  displace.setAttribute('scale', String(SCALE));
  displace.setAttribute('xChannelSelector', 'R');
  displace.setAttribute('yChannelSelector', 'G');
  filter.append(image, displace);
  defs().append(filter);
  shapes.set(key, name);
  return name;
}

function fit(): void {
  const panels = [...document.querySelectorAll<HTMLElement>(SELECTOR)].filter(
    (panel) =>
      !panel.parentElement?.closest(SELECTOR) &&
      panel.offsetWidth * panel.offsetHeight > 12000 &&
      panel.offsetWidth * panel.offsetHeight < 700000,
  );
  for (const panel of panels.slice(0, 10)) {
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    const radius = parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 0;
    const name = filterFor(width, height, radius);
    if (!name) continue;
    panel.style.setProperty('--liquid-bend', `url(#${name})`);
    panel.classList.add('has-liquid-bend');
  }
}

export function useLiquidPanels(pathname: string): void {
  useEffect(() => {
    if (!enabled()) return;
    let timer = window.setTimeout(fit, 260);
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(fit, 400);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
  }, [pathname]);
}
