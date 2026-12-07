import { Link } from 'react-router-dom';
import { formatDate, formatScore } from '../domain/format';
import { totalOf } from '../domain/scoring';
import type { Bean, BrewRecord } from '../domain/types';

const BUBBLE_PATH =
  'M72 0H328A72 72 0 0 1 400 72V118C400 172 388 214 366 240C356 214 342 196 310 184H72A72 72 0 0 1 0 112V72A72 72 0 0 1 72 0Z';

function BubbleFace({ open }: { open: boolean }) {
  return (
    <svg className="bubble-face" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <circle cx="10.5" cy="12" r="2.7" />
      <circle cx="21.5" cy="11" r="2.7" />
      {open ? (
        <path className="bubble-face-mouth is-open" d="M9.5 18.5c1.6 3.4 4.4 5 7.4 4.6 2-.3 3.5-1.6 4.4-3.4-4 .6-8 0-11.8-1.2Z" />
      ) : (
        <path className="bubble-face-mouth" d="M9.5 19c1.9 2.6 4.5 3.9 7.3 3.5 1.8-.3 3.2-1.4 4.1-3" />
      )}
    </svg>
  );
}

export function TastingBubbles({
  items,
}: {
  items: Array<{ bean: Bean; record: BrewRecord }>;
}) {
  if (items.length === 0) return null;

  return (
    <section className="tasting-feed" aria-label="最近品鉴">
      <div className="panel-head">
        <h2>最近品鉴</h2>
        <span className="panel-count">最近 {items.length} 次</span>
      </div>

      {items.map(({ bean, record }, index) => {
        const tailLeft = index % 2 === 1;
        const tone = index % 2 === 0 ? 'is-sun' : 'is-peri';
        return (
          <Link
            to={`/records/${record.id}`}
            className={`tasting-bubble ${tone} ${tailLeft ? 'is-tail-left' : 'is-tail-right'}`}
            key={record.id}
          >
            <svg className="bubble-shape" viewBox="0 0 400 240" preserveAspectRatio="none" aria-hidden="true">
              <path d={BUBBLE_PATH} transform={tailLeft ? 'translate(400 0) scale(-1 1)' : undefined} />
            </svg>
            <div className="bubble-body">
              <div className="bubble-top">
                <BubbleFace open={index % 2 === 1} />
                <strong>{bean.name}</strong>
                <span className="bubble-date">{formatDate(record.brewedAt)}</span>
              </div>
              <div className="bubble-main">
                <span className="bubble-score">{formatScore(totalOf(record))}</span>
                <span className="bubble-tags">
                  {record.flavorTags.length > 0 ? record.flavorTags.slice(0, 2).join(' · ') : '—'}
                </span>
              </div>
            </div>
          </Link>
        );
      })}
    </section>
  );
}
