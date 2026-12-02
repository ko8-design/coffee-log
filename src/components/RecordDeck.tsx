import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MiniBars } from './ui';
import { formatDate, formatScore, paramSummary } from '../domain/format';
import { totalOf } from '../domain/scoring';
import { stableIndex } from '../domain/vivid';
import type { BrewRecord } from '../domain/types';

const DECK_ART = ['/photos/deck-1.jpg', '/photos/deck-2.jpg', '/photos/deck-3.jpg'];

function artOf(recordId: string): string {
  return DECK_ART[stableIndex(recordId, DECK_ART.length)];
}

export function RecordDeck({ records }: { records: BrewRecord[] }) {
  const [open, setOpen] = useState(false);
  const shown = records.slice(0, 3);
  if (shown.length === 0) return null;

  const transforms = [
    'rotate(-7deg) translate(30px, 10px)',
    'rotate(-16deg) translate(4px, 0)',
    'rotate(-26deg) translate(-24px, -8px)',
  ];

  return (
    <div className={open ? 'deck is-open' : 'deck'}>
      {shown.map((record, index) => (
        <div
          className={index === 0 ? 'deck-card is-top' : 'deck-card'}
          key={record.id}
          style={{
            zIndex: 30 - index * 10,
            transform: open && index === 0 ? 'none' : transforms[index],
          }}
        >
          <img className="deck-art" src={artOf(record.id)} alt="" loading="lazy" />
          <span className="deck-date">{formatDate(record.brewedAt)}</span>
          <span className="deck-score">{formatScore(totalOf(record))}</span>

          {index === 0 ? (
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
                <button
                  type="button"
                  className="deck-collapse"
                  onClick={() => setOpen(false)}
                >
                  收起
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ))}

      <button
        type="button"
        className="deck-hit"
        aria-label={`放大最近一次冲煮，${formatDate(records[0].brewedAt)}`}
        onClick={() => setOpen(true)}
      />

      <span className="deck-hint" aria-hidden="true">
        最近 {shown.length} 次 · 点按展开
      </span>
    </div>
  );
}
