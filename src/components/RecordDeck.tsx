import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MiniBars } from './ui';
import { formatDate, formatScore, paramSummary } from '../domain/format';
import { totalOf } from '../domain/scoring';
import { stableIndex } from '../domain/vivid';
import type { BrewRecord } from '../domain/types';

const DECK_ART = ['/photos/deck-1.jpg', '/photos/deck-2.jpg', '/photos/deck-3.jpg'];

const DECK_TRANSFORMS = [
  'rotate(-8deg) translate(36px, 12px)',
  'rotate(-18deg) translate(6px, 2px)',
  'rotate(-28deg) translate(-28px, -8px)',
];

function artOf(recordId: string): string {
  return DECK_ART[stableIndex(recordId, DECK_ART.length)];
}

export function RecordDeck({
  records,
  onExpand,
}: {
  records: BrewRecord[];
  onExpand: (record: BrewRecord) => void;
}) {
  const slots: Array<BrewRecord | null> = [
    records[0] ?? null,
    records[1] ?? null,
    records[2] ?? null,
  ];
  const transforms = DECK_TRANSFORMS;

  return (
    <div className="deck">
      {slots.map((record, index) => (
        <div
          key={record?.id ?? `slot-${index}`}
          className={index === 0 ? 'deck-card is-top' : 'deck-card'}
          style={{ zIndex: 30 - index * 10, transform: transforms[index] }}
        >
          <img
            className="deck-art"
            src={record ? artOf(record.id) : DECK_ART[index]}
            alt=""
            loading="lazy"
          />
          {record ? (
            <>
              <span className="deck-date">{formatDate(record.brewedAt)}</span>
              <span className="deck-score">{formatScore(totalOf(record))}</span>
            </>
          ) : (
            <span className="deck-empty">待记录</span>
          )}
        </div>
      ))}

      {records[0] ? (
        <button
          type="button"
          className="deck-hit"
          aria-label={`放大最近一次冲煮，${formatDate(records[0].brewedAt)}`}
          onClick={() => onExpand(records[0])}
        />
      ) : null}

      <span className="deck-hint" aria-hidden="true">
        最近 {records.length} 次 · 点按展开
      </span>
    </div>
  );
}

export function RecordOverlay({
  record,
  onClose,
}: {
  record: BrewRecord;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="deck-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="deck-overlay-card" onClick={(event) => event.stopPropagation()}>
        <img className="deck-overlay-art" src={artOf(record.id)} alt="" />
        <span className="deck-date">{formatDate(record.brewedAt)}</span>
        <span className="deck-score">{formatScore(totalOf(record))}</span>
        <div className="deck-detail">
          <p className="deck-params">{paramSummary(record)}</p>
          <MiniBars values={record.scores} />
          {record.flavorTags.length > 0 ? (
            <div className="tag-row">
              {record.flavorTags.slice(0, 4).map((tag) => (
                <span className="tag" key={tag}>
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
          <div className="deck-actions">
            <Link to={`/records/${record.id}`} className="deck-link">
              查看完整记录
            </Link>
            <button type="button" className="deck-collapse" onClick={onClose}>
              收起
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
