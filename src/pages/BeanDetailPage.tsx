import { Link, useParams } from 'react-router-dom';
import { EmptyState, PageHeader, StatusBadge, TrendMark } from '../components/ui';
import { BeanShareButton } from '../components/ShareButtons';
import { CountryFlag } from '../components/flags';
import { Score } from '../components/Score';
import { PHOTOS, Photo, beanPhoto } from '../components/photos';
import { useStore } from '../data/store';
import { sortRecordsNewestFirst } from '../domain/filters';
import { formatDate, formatFullDate, formatScore, paramSummary, restDays, todayISO } from '../domain/format';
import { summarizeBean, totalOf } from '../domain/scoring';

export default function BeanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data } = useStore();
  const bean = data.beans.find((item) => item.id === id);

  if (!bean) {
    return (
      <div className="page">
        <PageHeader title="豆子详情" backTo="/beans" />
        <EmptyState
          title="找不到这支豆子"
          hint="它可能已经被删除。"
          action={
            <Link className="btn btn-primary" to="/beans">
              回到豆仓
            </Link>
          }
        />
      </div>
    );
  }

  const records = sortRecordsNewestFirst(data.records.filter((record) => record.beanId === bean.id));
  const summary = summarizeBean(bean.id, data.records);
  const days = restDays(bean.roastDate, todayISO());

  return (
    <div className="page">
      <PageHeader
        title="豆子详情"
        backTo="/beans"
        actions={
          <>
            <BeanShareButton bean={bean} records={data.records} />
            <Link to={`/records/new?beanId=${bean.id}`} className="btn btn-primary btn-small">
              记一次
            </Link>
          </>
        }
      />

      <section className="bean-sheet">
        <div className="bean-cover">
          <Photo
            src={bean.photo !== '' ? bean.photo : beanPhoto(bean.roastLevel)}
            alt={`${bean.name} 的豆子`}
            className="bean-cover-img"
            loading="eager"
          />
        </div>

        <div className="bean-title-block">
          <h2>{bean.name}</h2>
          <p>
            {[bean.roaster, bean.country, bean.region].filter(Boolean).join(' · ') ||
              '还没有产地信息'}
          </p>
          <StatusBadge status={bean.status} />
        </div>

        <div className="bean-facts">
          <div className="bean-fact">
            <strong>{bean.altitudeM === null ? '—' : bean.altitudeM}</strong>
            <span>海拔 / 米</span>
          </div>
          <div className="bean-fact">
            <strong>{days === null ? '—' : days}</strong>
            <span>养豆 / 天</span>
          </div>
          <div className="bean-fact">
            <strong>{bean.price === null ? '—' : bean.price}</strong>
            <span>价格 / 元</span>
          </div>
          <div className="bean-fact">
            <strong>{bean.weightG === null ? '—' : bean.weightG}</strong>
            <span>克数 / g</span>
          </div>
        </div>
      </section>

      <section className="card info-card">
        <dl className="info-grid">
          <div>
            <dt>品种</dt>
            <dd>{bean.variety || '—'}</dd>
          </div>
          <div>
            <dt>处理法</dt>
            <dd>{bean.process || '—'}</dd>
          </div>
          <div>
            <dt>烘焙度</dt>
            <dd>{bean.roastLevel}</dd>
          </div>
          <div>
            <dt>烘焙日期</dt>
            <dd>{formatFullDate(bean.roastDate) || '—'}</dd>
          </div>
          <div>
            <dt>入豆日期</dt>
            <dd>{formatFullDate(bean.purchasedDate) || '—'}</dd>
          </div>
          <div>
            <dt>状态</dt>
            <dd>{bean.status}</dd>
          </div>
        </dl>

        <div className="info-actions">
          <Link to={`/beans/${bean.id}/edit`} className="text-link">
            编辑豆子
          </Link>
        </div>

        {bean.notes ? <p className="info-notes">{bean.notes}</p> : null}
      </section>

      <section className="origin-photo-panel">
        <Photo src={PHOTOS.origin} alt="咖啡种植园" className="origin-photo" loading="lazy" />
        <div className="origin-overlay">
          <span className="origin-overlay-flag" aria-hidden="true">
            {bean.country ? <CountryFlag country={bean.country} /> : null}
          </span>
          <div className="origin-overlay-text">
            <strong>{bean.country || '未填写产地'}</strong>
            <span>
              {[bean.region, bean.altitudeM === null ? null : `${bean.altitudeM} m`]
                .filter(Boolean)
                .join(' · ') || '补上产区和海拔'}
            </span>
          </div>
        </div>
      </section>

      <section className="summary-strip card">
        <div>
          <span className="summary-label">平均总分</span>
          <strong className="summary-value">
            {summary.averageTotal === null ? '—' : formatScore(summary.averageTotal)}
          </strong>
        </div>
        <div>
          <span className="summary-label">冲煮次数</span>
          <strong className="summary-value">{summary.recordCount}</strong>
        </div>
        <div>
          <span className="summary-label">近三次</span>
          <span className="summary-value summary-trend">
            <TrendMark trend={summary.trend} />
          </span>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>冲煮时间线</h2>
          <span className="muted">{records.length} 条</span>
        </div>

        {records.length === 0 ? (
          <EmptyState
            title="还没有冲煮记录"
            hint="记下第一泡的参数和品鉴，之后就能对比养豆变化。"
            action={
              <Link to={`/records/new?beanId=${bean.id}`} className="btn btn-primary">
                记一次
              </Link>
            }
          />
        ) : (
          <div className="timeline">
            {records.map((record) => (
              <Link to={`/records/${record.id}`} className="timeline-row card" key={record.id}>
                <div className="timeline-main">
                  <strong>{formatDate(record.brewedAt)}</strong>
                  <span className="muted">{paramSummary(record)}</span>
                </div>
                <Score value={formatScore(totalOf(record))} label="分" />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
