import { useMemo } from 'react';
import type { Bean } from '../domain/types';
import { countryKey, countryName, CountryFlag } from './flags';
import { LAND, MAP_HEIGHT, MAP_WIDTH, ORIGIN_COORDS } from './world';

const DOT_STEP = 1.5;
const DOT_RADIUS = 0.38;

const LAND_DOTS: Array<[number, number]> = (() => {
  const dots: Array<[number, number]> = [];
  for (const [x, y, w, h] of LAND) {
    for (let dy = 0.75; dy < h; dy += DOT_STEP) {
      for (let dx = 0.75; dx < w; dx += DOT_STEP) {
        dots.push([x + dx, y + dy]);
      }
    }
  }
  return dots;
})();

export function OriginMap({ beans }: { beans: Bean[] }) {
  const origins = useMemo(() => {
    const map = new Map<string, { key: string; name: string; count: number }>();
    beans.forEach((bean) => {
      const key = countryKey(bean.country);
      if (!key) return;
      const current = map.get(key);
      if (current) current.count += 1;
      else map.set(key, { key, name: countryName(bean.country), count: 1 });
    });
    return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [beans]);

  const label =
    origins.length === 0
      ? '产地地图，还没有标记产地'
      : `产地地图，共 ${origins.length} 个产地：${origins.map((origin) => origin.name).join('、')}`;

  return (
    <div className="origin-map">
      <svg
        className="origin-map-svg"
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        role="img"
        aria-label={label}
      >
        <g className="origin-dots" aria-hidden="true">
          {LAND_DOTS.map(([x, y], index) => (
            <circle key={index} cx={x} cy={y} r={DOT_RADIUS} />
          ))}
        </g>
        <g className="origin-belt" aria-hidden="true">
          <line x1="0" y1="10.5" x2={MAP_WIDTH} y2="10.5" />
          <line x1="0" y1="18.5" x2={MAP_WIDTH} y2="18.5" />
        </g>
        {origins.map((origin) => {
          const coords = ORIGIN_COORDS[origin.key];
          if (!coords) return null;
          const [x, y] = coords;
          return (
            <g key={origin.key} className="origin-pin">
              <circle className="origin-pin-halo" cx={x} cy={y} r="2.6" />
              <circle className="origin-pin-core" cx={x} cy={y} r="1.1" />
              <title>{`${origin.name} ${origin.count} 支豆子`}</title>
            </g>
          );
        })}
      </svg>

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
