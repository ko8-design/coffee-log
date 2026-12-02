import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { BeanImage } from './BeanImage';
import { MiniBars } from './ui';
import { formatDate, formatScore, paramSummary } from '../domain/format';
import { totalOf } from '../domain/scoring';
import { stableIndex, vividOf } from '../domain/vivid';
import type { Bean, BrewRecord, Scores } from '../domain/types';

const DECK_ART = ['/photos/deck-1.jpg', '/photos/deck-2.jpg', '/photos/deck-3.jpg'];

const DECK_TRANSFORMS = [
  'rotate(-7deg) translate(34px, 14px)',
  'rotate(-16deg) translate(4px, 2px)',
  'rotate(-25deg) translate(-30px, -8px)',
];

const EMPTY_SCORES: Scores = { 酸质: 0, 甜感: 0, 苦: 0, Body: 0, 余韵: 0, 平衡: 0 };

function artOf(recordId: string): string {
  return DECK_ART[stableIndex(recordId, DECK_ART.length)];
}

function CardFace({
  bean,
  record,
  artIndex,
}: {
  bean: Bean;
  record: BrewRecord | null;
  artIndex: number;
}) {
  return (
    <>
      <div className="tasting-art">
        <img
          src={record ? artOf(record.id) : DECK_ART[artIndex]}
          alt=""
          width={500}
          height={666}
          loading={artIndex === 0 ? 'eager' : 'lazy'}
          decoding="async"
          onError={(event) => {
            event.currentTarget.style.display = 'none';
          }}
        />
        <span className="tasting-date">{record ? formatDate(record.brewedAt) : '待记录'}</span>
      </div>
      <div className="tasting-body">
        <div className="tasting-head">
          <BeanImage bean={bean} className="tasting-thumb" />
          <div className="tasting-id">
            <strong>{bean.name}</strong>
            <span>
              {[bean.roaster, bean.country].filter(Boolean).join(' · ') || '未填写烘焙商'}
            </span>
          </div>
          <span className="tasting-total">{record ? formatScore(totalOf(record)) : '—'}</span>
        </div>
        <MiniBars values={record ? record.scores : EMPTY_SCORES} />
        <p className="tasting-meta">
          {record ? paramSummary(record) : '还没有冲煮记录'}
        </p>
      </div>
    </>
  );
}

export function RecordDeck({
  bean,
  records,
  onExpand,
}: {
  bean: Bean;
  records: BrewRecord[];
  onExpand: (record: BrewRecord) => void;
}) {
  const slots: Array<BrewRecord | null> = [
    records[0] ?? null,
    records[1] ?? null,
    records[2] ?? null,
  ];

  return (
    <div className="deck">
      {slots.map((record, index) => (
        <div
          key={record?.id ?? `slot-${index}`}
          className="deck-card"
          style={
            {
              zIndex: 30 - index * 10,
              transform: DECK_TRANSFORMS[index],
              '--vivid-bg': vividOf(record?.id ?? `${bean.id}-slot-${index}`).bg,
            } as CSSProperties
          }
        >
          <CardFace bean={bean} record={record} artIndex={index} />
        </div>
      ))}

      {records[0] ? (
        <button
          type="button"
          className="deck-hit"
          aria-label={`放大最近一次评分，${formatDate(records[0].brewedAt)}`}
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
  bean,
  record,
  onClose,
}: {
  bean: Bean;
  record: BrewRecord;
  onClose: () => void;
}) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div className="deck-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div
        className="deck-overlay-card"
        style={{ '--vivid-bg': vividOf(record.id).bg } as CSSProperties}
        onClick={(event) => event.stopPropagation()}
      >
        <CardFace bean={bean} record={record} artIndex={0} />
        <div className="deck-extra">
          <p className="deck-params">{paramSummary(record)}</p>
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

export function FeaturedDeck({ bean, records }: { bean: Bean; records: BrewRecord[] }) {
  const [expanded, setExpanded] = useState<BrewRecord | null>(null);

  return (
    <>
      <RecordDeck bean={bean} records={records} onExpand={setExpanded} />
      {expanded ? (
        <RecordOverlay bean={bean} record={expanded} onClose={() => setExpanded(null)} />
      ) : null}
    </>
  );
}
