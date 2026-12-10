import { useEffect, useState } from 'react';

import { TABBAR_PATH } from '../navShape';

// Glisse 的液态玻璃：把元素的背景在边缘附近按向内法线位移，越靠近边越强，
// 形成透镜一样的折光。Chrome 支持在 backdrop-filter 里引用 SVG 滤镜，
// 其它浏览器只保留磨砂。地图按半分辨率生成，只算一次。

const BAND = 30;
const SCALE = 26;
const DENSITY = 0.5;

interface Bend {
  width: number;
  height: number;
  url: string;
}

function enabled(): boolean {
  // 只有 Chromium 支持在 backdrop-filter 里引用 SVG 滤镜；Safari 包括 CriOS 会退化为磨砂。
  return /Chrom(?:e|ium)\//.test(navigator.userAgent);
}

function displacement(width: number, height: number): string {
  const columns = Math.max(1, Math.round(width * DENSITY));
  const rows = Math.max(1, Math.round(height * DENSITY));
  const canvas = document.createElement('canvas');
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext('2d');
  if (!context) return '';

  context.setTransform(columns / 400, 0, 0, rows / 110, 0, 0);
  context.fillStyle = '#fff';
  context.fill(new Path2D(TABBAR_PATH));
  const image = context.getImageData(0, 0, columns, rows);
  const data = image.data;

  const inside = new Uint8Array(columns * rows);
  for (let i = 0; i < inside.length; i++) {
    inside[i] = data[i * 4 + 3] > 127 ? 1 : 0;
  }

  // 每个内部像素到最近外部像素的距离与方向（倒角距离变换）。
  const far = 1e6;
  const distance = new Float32Array(columns * rows);
  const nearX = new Int16Array(columns * rows);
  const nearY = new Int16Array(columns * rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const i = y * columns + x;
      if (inside[i]) {
        distance[i] = far;
        nearX[i] = -1;
        nearY[i] = -1;
      } else {
        nearX[i] = x;
        nearY[i] = y;
      }
    }
  }
  const relax = (i: number, j: number, cost: number) => {
    const candidate = distance[j] + cost;
    if (candidate < distance[i]) {
      distance[i] = candidate;
      nearX[i] = nearX[j];
      nearY[i] = nearY[j];
    }
  };
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const i = y * columns + x;
      if (!inside[i]) continue;
      if (x > 0) relax(i, i - 1, 1);
      if (y > 0) {
        relax(i, i - columns, 1);
        if (x > 0) relax(i, i - columns - 1, 1.4142);
        if (x < columns - 1) relax(i, i - columns + 1, 1.4142);
      }
    }
  }
  for (let y = rows - 1; y >= 0; y--) {
    for (let x = columns - 1; x >= 0; x--) {
      const i = y * columns + x;
      if (!inside[i]) continue;
      if (x < columns - 1) relax(i, i + 1, 1);
      if (y < rows - 1) {
        relax(i, i + columns, 1);
        if (x < columns - 1) relax(i, i + columns + 1, 1.4142);
        if (x > 0) relax(i, i + columns - 1, 1.4142);
      }
    }
  }

  const band = Math.min(BAND, 0.3 * Math.min(width, height)) * DENSITY;
  for (let i = 0; i < inside.length; i++) {
    data[i * 4] = 128;
    data[i * 4 + 1] = 128;
    data[i * 4 + 2] = 128;
    data[i * 4 + 3] = 255;
  }
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const i = y * columns + x;
      if (!inside[i] || distance[i] >= band) continue;
      const dx = x - nearX[i];
      const dy = y - nearY[i];
      const length = Math.hypot(dx, dy) || 1;
      const falloff = (1 - distance[i] / band) ** 2;
      data[i * 4] = 128 + (dx / length) * falloff * 127;
      data[i * 4 + 1] = 128 + (dy / length) * falloff * 127;
    }
  }

  context.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

export function useTabbarBend(): Bend | null {
  const [bend, setBend] = useState<Bend | null>(null);

  useEffect(() => {
    if (!enabled()) return;
    const fit = () => {
      const width = Math.min(520, window.innerWidth - 18);
      const height = 110;
      setBend((current) =>
        current && current.width === width && current.height === height
          ? current
          : { width, height, url: displacement(width, height) },
      );
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  return bend;
}

export function TabbarBendDefs({ bend }: { bend: Bend }) {
  return (
    <svg className="tabbar-bend-defs" aria-hidden="true" focusable="false">
      <defs>
        <filter
          id="tabbar-bend"
          filterUnits="userSpaceOnUse"
          primitiveUnits="userSpaceOnUse"
          x="0"
          y="0"
          width={bend.width}
          height={bend.height}
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={bend.url}
            x="0"
            y="0"
            width={bend.width}
            height={bend.height}
            preserveAspectRatio="none"
            result="bend"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="bend"
            scale={SCALE}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
