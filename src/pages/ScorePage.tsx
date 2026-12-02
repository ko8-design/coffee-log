import { useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, Field, MiniBars, PageHeader, TrendMark } from '../components/ui';
import { CountryFlag } from '../components/flags';
import { Score } from '../components/Score';
import { BeanImage } from '../components/BeanImage';
import { RecordDeck, RecordOverlay } from '../components/RecordDeck';
import { useStore } from '../data/store';
import {
  ALTITUDE_BANDS,
  EMPTY_SCORE_FILTERS,
  filterScoreRows,
  sortRecordsNewestFirst,
  sortScoreRows,
  uniqueValues,
  type ScoreFilters,
  type ScoreSort,
} from '../domain/filters';
import { formatDate, formatScore } from '../domain/format';
import { summarizeBean } from '../domain/scoring';
import { vividOf } from '../domain/vivid';
import { ROAST_LEVELS, type BrewRecord } from '../domain/types';

const SORTS: ScoreSort[] = ['average', 'count', 'latest'];
const SORT_LABELS: Record<ScoreSort, string> = {
  average: '平均总分',
  count: '记录次数',
  latest: '最近评分',
};

export default function ScorePage() {
  const { data } = useStore();
  const [filters, setFilters] = useState<ScoreFilters>(EMPTY_SCORE_FILTERS);
  const [sort, setSort] = useState<ScoreSort>('average');
  const [expanded, setExpanded] = useState<BrewRecord | null>(null);

  const countries = useMemo(() => uniqueValues(data.beans.map((bean) => bean.country)), [data.beans]);
  const processes = useMemo(() => uniqueValues(data.beans.map((bean) => bean.process)), [data.beans]);
  const varieties = useMemo(() => uniqueValues(data.beans.map((bean) => bean.variety)), [data.beans]);
  const regions = useMemo(() => uniqueValues(data.beans.map((bean) => bean.region)), [data.beans]);
  const roasters = useMemo(() => uniqueValues(data.beans.map((bean) => bean.roaster)), [data.beans]);

  const rows = useMemo(
    () =>
      data.beans
        .map((bean) => ({ bean, summary: summarizeBean(bean.id, data.records) }))
        .filter((row) => row.summary.recordCount > 0),
    [data.beans, data.records],
  );

  const recordsByBean = useMemo(() => {
    const map = new Map<string, BrewRecord[]>();
    for (const record of sortRecordsNewestFirst(data.records)) {
      const list = map.get(record.beanId);
      if (list) list.push(record);
      else map.set(record.beanId, [record]);
    }
    return map;
  }, [data.records]);

  const visible = useMemo(() => sortScoreRows(filterScoreRows(rows, filters), sort), [rows, filters, sort]);

  const featured = visible[0];
  const rest = visible.slice(1);

  const moreActive = [
    filters.region,
    filters.altitude,
    filters.roastLevel,
    filters.roaster,
    filters.roastFrom,
    filters.roastTo,
    filters.minScore,
    filters.maxScore,
    filters.minCount,
  ].filter((value) => value !== '').length;

  return (
    <div className="page">
      <PageHeader title="评分" subtitle="按豆子比较六维和总分" />

      {featured ? (
        <section className="score-hero">
          <Link to={`/beans/${featured.bean.id}`} className="score-card-head">
            <div className="score-card-id">
              <BeanImage bean={featured.bean} className="thumb-photo" />
              <div>
                <h2>{featured.bean.name}</h2>
                <p className="bean-origin">
                  <CountryFlag country={featured.bean.country} />
                  <span>
                    {[featured.bean.roaster, featured.bean.country, featured.bean.region]
                      .filter(Boolean)
                      .join('　') || '未填写产地'}
                  </span>
                </p>
              </div>
            </div>
            <div className="score-card-total">
              <Score
                value={
                  featured.summary.averageTotal === null
                    ? '—'
                    : formatScore(featured.summary.averageTotal)
                }
                label="平均"
              />
              <TrendMark trend={featured.summary.trend} />
            </div>
          </Link>

          <RecordDeck
            records={recordsByBean.get(featured.bean.id) ?? []}
            onExpand={setExpanded}
          />

          {featured.summary.dimensionAverages ? (
            <MiniBars values={featured.summary.dimensionAverages} />
          ) : null}

          <div className="score-card-foot">
            <span>{featured.summary.recordCount} 次记录</span>
            <span>
              最近{' '}
              {featured.summary.latestBrewedAt ? formatDate(featured.summary.latestBrewedAt) : '—'}
            </span>
          </div>
        </section>
      ) : null}

      <section className="card filter-panel">
        <div className="form-grid filter-grid">
          <Field label="国家">
            <select
              className="input"
              name="country"
              value={filters.country}
              onChange={(event) => setFilters((current) => ({ ...current, country: event.target.value }))}
            >
              <option value="">全部</option>
              {countries.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </Field>
          <Field label="处理法">
            <select
              className="input"
              name="process"
              value={filters.process}
              onChange={(event) => setFilters((current) => ({ ...current, process: event.target.value }))}
            >
              <option value="">全部</option>
              {processes.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </Field>
          <Field label="品种">
            <select
              className="input"
              name="variety"
              value={filters.variety}
              onChange={(event) => setFilters((current) => ({ ...current, variety: event.target.value }))}
            >
              <option value="">全部</option>
              {varieties.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      <details className="filter-more">
        <summary>更多筛选{moreActive > 0 ? `（${moreActive}）` : ''}</summary>
        <div className="form-grid">
          <Field label="产区">
            <select
              className="input"
              name="region"
              value={filters.region}
              onChange={(event) => setFilters((current) => ({ ...current, region: event.target.value }))}
            >
              <option value="">全部</option>
              {regions.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </Field>
          <Field label="海拔段">
            <select
              className="input"
              name="altitude"
              value={filters.altitude}
              onChange={(event) => setFilters((current) => ({ ...current, altitude: event.target.value }))}
            >
              <option value="">全部</option>
              {ALTITUDE_BANDS.map((band) => (
                <option key={band} value={band}>
                  {band}
                </option>
              ))}
            </select>
          </Field>
          <Field label="烘焙度">
            <select
              className="input"
              name="roastLevel"
              value={filters.roastLevel}
              onChange={(event) => setFilters((current) => ({ ...current, roastLevel: event.target.value }))}
            >
              <option value="">全部</option>
              {ROAST_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </Field>
          <Field label="烘焙商">
            <select
              className="input"
              name="roaster"
              value={filters.roaster}
              onChange={(event) => setFilters((current) => ({ ...current, roaster: event.target.value }))}
            >
              <option value="">全部</option>
              {roasters.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </Field>
          <Field label="烘焙日期从">
            <input
              className="input"
              type="date"
              name="roastFrom"
              value={filters.roastFrom}
              onChange={(event) => setFilters((current) => ({ ...current, roastFrom: event.target.value }))}
            />
          </Field>
          <Field label="烘焙日期到">
            <input
              className="input"
              type="date"
              name="roastTo"
              value={filters.roastTo}
              onChange={(event) => setFilters((current) => ({ ...current, roastTo: event.target.value }))}
            />
          </Field>
          <Field label="平均分下限">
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
          <Field label="平均分上限">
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
          <Field label="记录次数下限">
            <input
              className="input"
              type="number"
              min={0}
              step="1"
              inputMode="numeric"
              name="minCount"
              value={filters.minCount}
              onChange={(event) => setFilters((current) => ({ ...current, minCount: event.target.value }))}
              placeholder="0"
            />
          </Field>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-small"
          onClick={() => setFilters(EMPTY_SCORE_FILTERS)}
        >
          清除筛选
        </button>
      </details>

      <div className="segmented" role="tablist" aria-label="排序方式">
        {SORTS.map((option) => (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={sort === option}
            className={sort === option ? 'active' : ''}
            onClick={() => setSort(option)}
          >
            {SORT_LABELS[option]}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="还没有可比较的评分"
          hint="先录几次带品鉴的冲煮，这里会按豆子聚合。"
          action={
            <Link to="/records/new" className="btn btn-primary">
              记一次
            </Link>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title="没有符合筛选的豆子"
          hint="放宽筛选条件再看看。"
          action={
            <button type="button" className="btn btn-ghost" onClick={() => setFilters(EMPTY_SCORE_FILTERS)}>
              清除筛选
            </button>
          }
        />
      ) : (
        <div className="list">
          {rest.map(({ bean, summary }) => (
            <article
              className="card score-card is-vivid"
              key={bean.id}
              style={{ '--vivid-bg': vividOf(bean.id).bg } as CSSProperties}
            >
              <Link to={`/beans/${bean.id}`} className="score-card-head">
                <div className="score-card-id">
                  <BeanImage bean={bean} className="thumb-photo" />
                  <div>
                    <h2>{bean.name}</h2>
                    <p className="bean-origin">
                      <CountryFlag country={bean.country} />
                      <span>
                        {[bean.roaster, bean.country, bean.region].filter(Boolean).join('　') ||
                          '未填写产地'}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="score-card-total">
                  <Score
                    value={summary.averageTotal === null ? '—' : formatScore(summary.averageTotal)}
                    label="平均"
                  />
                  <TrendMark trend={summary.trend} />
                </div>
              </Link>

              <p className="bean-meta">
                {[bean.variety, bean.process, bean.roastLevel].filter(Boolean).join('　') || '—'}
              </p>

              {summary.dimensionAverages ? <MiniBars values={summary.dimensionAverages} /> : null}

              <div className="score-card-foot">
                <span>{summary.recordCount} 次记录</span>
                <span>最近 {summary.latestBrewedAt ? formatDate(summary.latestBrewedAt) : '—'}</span>
              </div>
            </article>
          ))}
        </div>
      )}

      {expanded ? (
        <RecordOverlay record={expanded} onClose={() => setExpanded(null)} />
      ) : null}
    </div>
  );
}
