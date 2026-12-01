import { formatClock } from '../domain/format';
import type { PourSegment } from '../domain/types';

export function PourTimeline({
  pours,
  totalTimeSec,
  compact = false,
  emptyHint,
}: {
  pours: PourSegment[];
  totalTimeSec: number;
  compact?: boolean;
  emptyHint?: string;
}) {
  const points = [...pours]
    .filter((pour) => Number.isFinite(pour.atSec) && pour.atSec >= 0)
    .sort((a, b) => a.atSec - b.atSec);
  const span = Math.max(totalTimeSec, points[points.length - 1]?.atSec ?? 0, 1);

  if (points.length === 0) {
    if (compact) return null;
    return <div className="pour-timeline-empty">{emptyHint ?? '还没有分段注水'}</div>;
  }

  const description = points
    .map((pour, index) => `第 ${index + 1} 段 ${pour.waterMl} 毫升，${formatClock(pour.atSec)}`)
    .join('；');

  return (
    <div
      className={compact ? 'pour-timeline pour-timeline-compact' : 'pour-timeline'}
      role="img"
      aria-label={`分段注水：${description}`}
    >
      <div className="pour-track">
        {points.map((pour, index) => {
          const isLast = index === points.length - 1;
          return (
            <div
              className="pour-point"
              key={`${pour.atSec}-${index}`}
              style={{ left: `${(pour.atSec / span) * 100}%` }}
            >
              {compact ? null : <span className="pour-water">{pour.waterMl} ml</span>}
              <span
                className={isLast ? 'pour-dot pour-dot-last' : 'pour-dot'}
                style={{ animationDelay: `${index * 60}ms` }}
              />
              {compact ? null : <span className="pour-time">{formatClock(pour.atSec)}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
