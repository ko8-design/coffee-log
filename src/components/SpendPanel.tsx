import { useMemo } from 'react';
import { todayISO } from '../domain/format';
import { formatYuan, monthOf, monthlySpend } from '../domain/spend';
import type { Bean } from '../domain/types';

interface SpendPanelProps {
  beans: Bean[];
}

type DeltaTone = 'up' | 'down' | 'flat';

function deltaOf(current: number, previous: number): { text: string; tone: DeltaTone } | null {
  if (current === 0 && previous === 0) return null;
  if (previous === 0) return { text: '上月没有买豆', tone: 'up' };
  const diff = current - previous;
  if (diff > 0) return { text: `比上月多 ¥${formatYuan(diff)}`, tone: 'up' };
  if (diff < 0) return { text: `比上月少 ¥${formatYuan(-diff)}`, tone: 'down' };
  return { text: '与上月持平', tone: 'flat' };
}

export function SpendPanel({ beans }: SpendPanelProps) {
  const series = useMemo(() => {
    const endMonth = monthOf(todayISO()) ?? '1970-01';
    return monthlySpend(beans, endMonth, 6);
  }, [beans]);

  const current = series[series.length - 1];
  const previous = series[series.length - 2];
  const delta = deltaOf(current.total, previous.total);
  const max = Math.max(...series.map((entry) => entry.total), 0);
  const hasAny = series.some((entry) => entry.total > 0);

  const subline = current.count > 0
    ? [ `${current.count} 支豆子`, current.weightG > 0 ? `共 ${current.weightG} g` : null ]
        .filter(Boolean)
        .join(' · ')
    : hasAny
      ? '本月还没买豆'
      : '记下买豆价格，这里会按月累计';

  const aria = `最近六个月花费：${series
    .map((entry) => `${entry.label} ${formatYuan(entry.total)} 元`)
    .join('，')}`;

  return (
    <section className="card spend-panel" aria-label="月度花费">
      <div className="spend-head">
        <span className="spend-kicker">本月花费</span>
        <span className="spend-span">近六个月</span>
      </div>

      <div className="spend-main">
        <strong className="spend-total">
          <span className="spend-currency">¥</span>
          {formatYuan(current.total)}
        </strong>
        {delta ? (
          <span className={`spend-delta is-${delta.tone}`}>{delta.text}</span>
        ) : null}
      </div>

      <p className="spend-sub">{subline}</p>

      <div className="spend-chart" role="img" aria-label={aria}>
        {series.map((entry) => {
          const isCurrent = entry.month === current.month;
          const height = max > 0 ? Math.max(6, Math.round((entry.total / max) * 100)) : 0;
          return (
            <span
              key={entry.month}
              className={['spend-bar', isCurrent ? 'is-current' : '', entry.total === 0 ? 'is-empty' : '']
                .filter(Boolean)
                .join(' ')}
            >
              <span style={{ height: `${height}%` }} />
            </span>
          );
        })}
      </div>

      <div className="spend-axis" aria-hidden="true">
        {series.map((entry) => (
          <span
            key={entry.month}
            className={entry.month === current.month ? 'is-current' : ''}
          >
            {entry.label}
          </span>
        ))}
      </div>
    </section>
  );
}
