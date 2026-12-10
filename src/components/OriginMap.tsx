import { useEffect, useMemo, useRef } from 'react';
import type { Bean } from '../domain/types';
import { countryKey, countryName, CountryFlag } from './flags';
import { LAND_MASK } from './landMask';
import { MAP_HEIGHT, MAP_WIDTH, ORIGIN_COORDS } from './world';

const STEP = 3;
const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const TILT = 14 * RAD;

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Origin {
  key: string;
  name: string;
  count: number;
}

function isLand(lon: number, lat: number): boolean {
  const col = Math.min(359, Math.max(0, Math.floor(lon + 180)));
  const row = Math.min(179, Math.max(0, Math.floor(90 - lat)));
  const digit = parseInt(LAND_MASK[row][col >> 2], 16);
  return (digit & (8 >> (col & 3))) !== 0;
}

function toVector(lonDeg: number, latDeg: number): Vec3 {
  const lon = lonDeg * RAD;
  const lat = latDeg * RAD;
  return {
    x: Math.cos(lat) * Math.sin(lon),
    y: Math.sin(lat),
    z: Math.cos(lat) * Math.cos(lon),
  };
}

const LAND_DOTS: Vec3[] = (() => {
  const dots: Vec3[] = [];
  for (let lat = -87; lat <= 87; lat += STEP) {
    for (let lon = -180; lon < 180; lon += STEP) {
      if (isLand(lon + STEP / 2, lat)) dots.push(toVector(lon + STEP / 2, lat));
    }
  }
  return dots;
})();

function originVector(key: string): Vec3 | null {
  const coords = ORIGIN_COORDS[key];
  if (!coords) return null;
  const lon = (coords[0] / MAP_WIDTH) * 360 - 180;
  const lat = 90 - (coords[1] / MAP_HEIGHT) * 180;
  return toVector(lon, lat);
}

function puddlePath(width: number, height: number): Path2D {
  const min = Math.min(width, height);
  const cx = width / 2;
  const cy = height / 2;
  const base = min * 0.435;
  const sx = width / min;
  const sy = height / min;
  const path = new Path2D();
  const steps = 180;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * TAU;
    const r =
      base *
      (1 +
        0.06 * Math.sin(3 * t + 0.6) +
        0.04 * Math.sin(5 * t + 2.2) +
        0.025 * Math.cos(7 * t + 0.9) +
        0.035 * Math.sin(2 * t - 1.1));
    const x = cx + Math.cos(t) * r * sx;
    const y = cy + Math.sin(t) * r * sy;
    if (i === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  }
  path.closePath();
  return path;
}

export function OriginMap({ beans }: { beans: Bean[] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const origins = useMemo(() => {
    const map = new Map<string, Origin>();
    beans.forEach((bean) => {
      const key = countryKey(bean.country);
      if (!key) return;
      const current = map.get(key);
      if (current) current.count += 1;
      else map.set(key, { key, name: countryName(bean.country), count: 1 });
    });
    return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [beans]);

  const pins = useMemo(
    () =>
      origins
        .map((origin) => ({ ...origin, vector: originVector(origin.key) }))
        .filter((origin): origin is Origin & { vector: Vec3 } => origin.vector !== null),
    [origins],
  );

  const label =
    origins.length === 0
      ? '产地地球，还没有标记产地'
      : `产地地球，共 ${origins.length} 个产地：${origins.map((origin) => origin.name).join('、')}`;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let radius = 0;
    let puddle: Path2D | null = null;
    let angle = 0;
    let dragging = false;
    let lastX = 0;
    let resumeAt = 0;
    let raf = 0;
    let running = false;
    let visible = true;
    let lastFrame = 0;
    let disposed = false;
    const flags = new Map<string, HTMLImageElement>();

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const project = (v: Vec3) => {
      const ct = Math.cos(TILT);
      const st = Math.sin(TILT);
      const y1 = v.y * ct - v.z * st;
      const z1 = v.y * st + v.z * ct;
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      const x2 = v.x * ca + z1 * sa;
      const z2 = -v.x * sa + z1 * ca;
      return {
        x: width / 2 + radius * x2,
        y: height / 2 - radius * y1,
        z: z2,
      };
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      if (!puddle) return;

      const min = Math.min(width, height);

      ctx.save();
      ctx.fillStyle = '#9b9ef0';
      ctx.fill(puddle);
      ctx.clip(puddle);

      ctx.beginPath();
      ctx.arc(width / 2, height / 2, radius, 0, TAU);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();

      for (const dot of LAND_DOTS) {
        const p = project(dot);
        if (p.z <= 0) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 0.9 + p.z * 0.9, 0, TAU);
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.2 + p.z * 0.75).toFixed(3)})`;
        ctx.fill();
      }

      const placed: Array<{ x: number; y: number }> = [];
      for (const pin of pins) {
        const p = project(pin.vector);
        if (p.z <= 0.02) continue;

        let px = p.x;
        let py = p.y;
        for (let attempt = 0; attempt < 6; attempt++) {
          let moved = false;
          for (const q of placed) {
            const dx = px - q.x;
            const dy = py - q.y;
            const distance = Math.hypot(dx, dy);
            if (distance < 18) {
              const nx = distance > 0.01 ? dx / distance : 1;
              const ny = distance > 0.01 ? dy / distance : 0;
              px = q.x + nx * 18;
              py = q.y + ny * 18;
              moved = true;
            }
          }
          if (!moved) break;
        }
        placed.push({ x: px, y: py });

        if (Math.hypot(px - p.x, py - p.y) > 2) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(px, py);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        const size = 14 + p.z * 4;
        const r = size / 2;
        ctx.beginPath();
        ctx.arc(px, py, r + 1.6, 0, TAU);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.fill();

        const flag = flags.get(pin.key);
        if (flag && flag.complete && flag.naturalWidth > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(px, py, r, 0, TAU);
          ctx.clip();
          const scale = Math.max((r * 2) / flag.naturalWidth, (r * 2) / flag.naturalHeight);
          const dw = flag.naturalWidth * scale;
          const dh = flag.naturalHeight * scale;
          ctx.drawImage(flag, px - dw / 2, py - dh / 2, dw, dh);
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, r * 0.55, 0, TAU);
          ctx.fillStyle = '#cf3897';
          ctx.fill();
        }
      }

      ctx.restore();

      ctx.fillStyle = '#9b9ef0';
      ctx.beginPath();
      ctx.arc(width * 0.08, height * 0.86, min * 0.028, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(width * 0.035, height * 0.68, min * 0.014, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(width * 0.93, height * 0.15, min * 0.012, 0, TAU);
      ctx.fill();
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      radius = Math.min(width, height) / 2 - 16;
      puddle = puddlePath(width, height);
      draw();
    };

    const frame = (time: number) => {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      if (time - lastFrame < 32) return;
      lastFrame = time;
      if (!dragging && time > resumeAt) angle += 0.0045;
      draw();
    };

    const start = () => {
      if (running || reduced) return;
      running = true;
      lastFrame = 0;
      raf = requestAnimationFrame(frame);
    };

    const stop = () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    for (const pin of pins) {
      const flag = new Image();
      flag.decoding = 'async';
      flag.onload = () => {
        if (!disposed) draw();
      };
      flag.src = `https://flagcdn.com/w80/${pin.key}.png`;
      flags.set(pin.key, flag);
    }

    resize();
    if (!reduced) start();

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !document.hidden) start();
      else stop();
    });
    intersection.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) stop();
      else if (visible) start();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const onDown = (event: PointerEvent) => {
      dragging = true;
      lastX = event.clientX;
      canvas.setPointerCapture(event.pointerId);
      stop();
      draw();
    };

    const onMove = (event: PointerEvent) => {
      if (!dragging) return;
      const dx = event.clientX - lastX;
      lastX = event.clientX;
      angle += dx * 0.008;
      draw();
    };

    const onUp = (event: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      resumeAt = performance.now() + 1600;
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      start();
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    return () => {
      disposed = true;
      stop();
      observer.disconnect();
      intersection.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
    };
  }, [pins]);

  return (
    <div className="origin-map">
      <div className="origin-globe-wrap">
        <canvas ref={canvasRef} className="origin-globe" role="img" aria-label={label} />
      </div>

      <div className="origin-map-legend">
        {origins.length === 0 ? (
          <span className="map-legend-empty">还没有产地</span>
        ) : (
          origins.map((origin) => (
            <span className="map-legend-item" key={origin.key}>
              <CountryFlag country={origin.name} />
              {origin.name}
              {origin.count > 1 ? ` ×${origin.count}` : ''}
            </span>
          ))
        )}
      </div>
    </div>
  );
}
