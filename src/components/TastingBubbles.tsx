import { Link } from 'react-router-dom';
import { formatDate, formatScore, paramSummary } from '../domain/format';
import { totalOf } from '../domain/scoring';
import type { Bean, BrewRecord } from '../domain/types';

const BUBBLE_PATH =
  'M72 0H328A72 72 0 0 1 400 72V118C400 172 388 214 366 240C356 214 342 196 310 184H72A72 72 0 0 1 0 112V72A72 72 0 0 1 72 0Z';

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
                <strong>{bean.name}</strong>
                <span className="bubble-date">{formatDate(record.brewedAt)}</span>
              </div>
              <div className="bubble-main">
                <span className="bubble-score">{formatScore(totalOf(record))}</span>
                <span className="bubble-tags">
                  {record.flavorTags.length > 0 ? record.flavorTags.slice(0, 2).join(' · ') : '—'}
                </span>
              </div>
              <span className="bubble-meta">{paramSummary(record)}</span>
            </div>
          </Link>
        );
      })}
    </section>
  );
}
