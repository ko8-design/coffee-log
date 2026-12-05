import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, Field, PageHeader } from '../components/ui';
import { PourTimeline } from '../components/PourTimeline';
import { CountryFlag } from '../components/flags';
import { Score } from '../components/Score';
import { toneClass, toneOfTags } from '../components/flavorTone';
import { useStore } from '../data/store';
import { EMPTY_RECORD_FILTERS, filterRecords, type RecordFilters } from '../domain/filters';
import { formatDate, formatScore, paramSummary } from '../domain/format';
import { totalOf } from '../domain/scoring';

export default function RecordsPage() {
  const { data } = useStore();
  const [filters, setFilters] = useState<RecordFilters>(EMPTY_RECORD_FILTERS);
  const [showFilters, setShowFilters] = useState(false);

  const records = useMemo(() => filterRecords(data.records, filters), [data.records, filters]);
  const activeCount = [
    filters.beanId !== 'all',
    filters.from !== '',
    filters.to !== '',
    filters.minScore !== '',
    filters.maxScore !== '',
  ].filter(Boolean).length;

  return (
    <div className="page">
      <PageHeader
        title="记录"
        subtitle={`${data.records.length} 次冲煮`}
        actions={
          <>
            <button
              type="button"
              className={activeCount > 0 ? 'btn btn-ghost btn-small active' : 'btn btn-ghost btn-small'}
              onClick={() => setShowFilters((current) => !current)}
            >
              筛选{activeCount > 0 ? ` ${activeCount}` : ''}
            </button>
            <Link to="/records/new" className="btn btn-primary btn-small">
              记一次
            </Link>
          </>
        }
      />

      {showFilters ? (
        <section className="card filter-panel">
          <div className="form-grid">
            <Field label="豆子" wide>
              <select
                className="input"
                name="beanId"
                value={filters.beanId}
                onChange={(event) => setFilters((current) => ({ ...current, beanId: event.target.value }))}
              >
                <option value="all">全部豆子</option>
                {data.beans.map((bean) => (
                  <option key={bean.id} value={bean.id}>
                    {bean.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="起始日期">
              <input
                className="input"
                type="date"
                name="from"
                value={filters.from}
                onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value }))}
              />
            </Field>
            <Field label="结束日期">
              <input
                className="input"
                type="date"
                name="to"
                value={filters.to}
                onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value }))}
              />
            </Field>
            <Field label="评分下限">
              <input
                className="input"
                type="number"
                min={0}
                max={10}
                step="0.1"
                inputMode="decimal"
                name="minScore"
                value={filters.minScore}
                onChange={(event) => setFilters((current) => ({ ...current, minScore: event.target.value }))}
                placeholder="0"
              />
            </Field>
            <Field label="评分上限">
              <input
                className="input"
                type="number"
                min={0}
                max={10}
                step="0.1"
                inputMode="decimal"
                name="maxScore"
                value={filters.maxScore}
                onChange={(event) => setFilters((current) => ({ ...current, maxScore: event.target.value }))}
                placeholder="10"
              />
            </Field>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-small"
            onClick={() => setFilters(EMPTY_RECORD_FILTERS)}
          >
            清除筛选
          </button>
        </section>
      ) : null}

      {data.records.length === 0 ? (
        <EmptyState
          title="还没有冲煮记录"
          hint="每冲一泡就记一条，参数和品鉴都留在同一条记录里。"
          action={
            <Link to="/records/new" className="btn btn-primary">
              记一次
            </Link>
          }
        />
      ) : records.length === 0 ? (
        <EmptyState
          title="没有符合条件的记录"
          hint="放宽日期或评分范围再看看。"
          action={
            <button type="button" className="btn btn-ghost" onClick={() => setFilters(EMPTY_RECORD_FILTERS)}>
              清除筛选
            </button>
          }
        />
      ) : (
        <div className="record-stack">
          {records.map((record) => {
            const bean = data.beans.find((item) => item.id === record.beanId);
            const tone = toneClass(toneOfTags(record.flavorTags));
            return (
              <article className={['record-row', tone].filter(Boolean).join(' ')} key={record.id}>
                <Link to={`/records/${record.id}`} className="record-row-main">
                  <div className="record-row-head">
                    <span className="record-row-name">
                      {bean ? <CountryFlag country={bean.country} /> : null}
                      <strong>{bean?.name ?? '未知豆子'}</strong>
                    </span>
                    <span className="record-date">{formatDate(record.brewedAt)}</span>
                  </div>
                  <div className="record-row-mid">
                    <span className="record-params">{paramSummary(record)}</span>
                    <Score value={formatScore(totalOf(record))} label="分" />
                  </div>
                  <PourTimeline pours={record.pours} totalTimeSec={record.totalTimeSec} compact />
                </Link>
                <div className="record-row-foot">
                  {record.flavorTags.length > 0 ? (
                    <div className="tag-row">
                      {record.flavorTags.slice(0, 4).map((tag) => (
                        <span className="tag" key={tag}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <Link to={`/records/${record.id}/clone`} className="text-link">
                    复刻
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
