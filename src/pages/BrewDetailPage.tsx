import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmptyState, PageHeader } from '../components/ui';
import { BrewShareButton } from '../components/ShareButtons';
import { PourTimeline } from '../components/PourTimeline';
import { CountryFlag } from '../components/flags';
import { Score } from '../components/Score';
import { toneClass, toneOfTags } from '../components/flavorTone';
import { useStore } from '../data/store';
import { formatDate, formatDuration, formatScore } from '../domain/format';
import { totalOf } from '../domain/scoring';
import { SCORE_DIMENSIONS } from '../domain/types';

export default function BrewDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, deleteRecord } = useStore();
  const navigate = useNavigate();
  const record = data.records.find((item) => item.id === id);

  if (!record) {
    return (
      <div className="page">
        <PageHeader title="冲煮详情" backTo="/records" />
        <EmptyState
          title="找不到这条记录"
          hint="它可能已经被删除。"
          action={
            <Link className="btn btn-primary" to="/records">
              回到记录页
            </Link>
          }
        />
      </div>
    );
  }

  const bean = data.beans.find((item) => item.id === record.beanId);
  const total = totalOf(record);
  const tasteTone = toneClass(toneOfTags(record.flavorTags));
  const equipmentName = (equipmentId: string | null): string => {
    if (!equipmentId) return '—';
    const item = data.equipment.find((entry) => entry.id === equipmentId);
    if (!item) return '已删除器材';
    return [item.brand, item.model].filter(Boolean).join(' ') || item.category;
  };

  const handleDelete = () => {
    if (!window.confirm('删除这条冲煮记录？此操作不可撤销。')) return;
    deleteRecord(record.id);
    navigate('/records', { replace: true });
  };

  return (
    <div className="page">
      <PageHeader
        title="冲煮详情"
        subtitle={formatDate(record.brewedAt)}
        backTo="/records"
        actions={
          <>
            <BrewShareButton bean={bean} record={record} />
            <Link to={`/records/${record.id}/edit`} className="btn btn-ghost btn-small">
              编辑
            </Link>
          </>
        }
      />

      <section className="record-hero card">
        <div className="record-hero-main">
          <Link to={`/beans/${record.beanId}`} className="record-bean">
            {bean?.name ?? '未知豆子'}
          </Link>
          <p className="record-origin">
          {bean ? <CountryFlag country={bean.country} /> : null}
            <span>
              {bean
                ? [bean.roaster, bean.country, bean.region].filter(Boolean).join('　')
                : '豆子已被删除'}
            </span>
          </p>
        </div>
        <div className="record-hero-score">
          <Score
            value={formatScore(total)}
            size="xl"
            label={record.manualTotal === null ? '六维均值' : '手动覆盖'}
          />
        </div>
      </section>

      <section className="card form-section">
        <h2>冲煮</h2>
        {record.pours.length > 0 ? (
          <PourTimeline pours={record.pours} totalTimeSec={record.totalTimeSec} />
        ) : null}
        <div className="detail-grid">
          <div className="detail-row">
            <span className="detail-label">粉量</span>
            <span className="detail-value">{record.doseG} g</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">注水量</span>
            <span className="detail-value">{record.waterMl} ml</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">粉水比</span>
            <span className="detail-value">1:{record.ratio}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">水温</span>
            <span className="detail-value">{record.waterTempC} °C</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">研磨刻度</span>
            <span className="detail-value">{record.grindSetting || '—'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">总时长</span>
            <span className="detail-value">{formatDuration(record.totalTimeSec)}</span>
          </div>
        </div>

        {record.notes ? <p className="prose">{record.notes}</p> : null}
      </section>

      <section className="card form-section tint-aqua">
        <h2>器材</h2>
        <div className="detail-grid">
          <div className="detail-row">
            <span className="detail-label">磨豆机</span>
            <span className="detail-value">{equipmentName(record.grinderId)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">壶</span>
            <span className="detail-value">{equipmentName(record.kettleId)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">秤</span>
            <span className="detail-value">{equipmentName(record.scaleId)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">滤杯</span>
            <span className="detail-value">{equipmentName(record.dripperId)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">滤纸</span>
            <span className="detail-value">{equipmentName(record.filterPaperId)}</span>
          </div>
        </div>
      </section>

      <section
        className={['card', 'form-section', 'taste-panel', tasteTone].filter(Boolean).join(' ')}
      >
        <h2>品鉴</h2>
        <div className="detail-grid">
          <div className="detail-row">
            <span className="detail-label">干香</span>
            <span className="detail-value">{record.aromaDry || '—'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">湿香</span>
            <span className="detail-value">{record.aromaWet || '—'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">中温风味</span>
            <span className="detail-value">{record.flavorMidTemp || '—'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">低温风味</span>
            <span className="detail-value">{record.flavorLowTemp || '—'}</span>
          </div>
        </div>

        {record.flavorTags.length > 0 ? (
          <div className="tag-row">
            {record.flavorTags.map((tag) => (
              <span className="tag" key={tag}>
                {tag}
              </span>
            ))}
          </div>
        ) : null}

        <div className="score-rows">
          {SCORE_DIMENSIONS.map((dimension) => (
            <div className="score-row" key={dimension}>
              <span>{dimension}</span>
              <span className="score-track">
                <span style={{ width: `${Math.min(100, Math.max(0, record.scores[dimension] * 10))}%` }} />
              </span>
              <strong>{record.scores[dimension].toFixed(1)}</strong>
            </div>
          ))}
        </div>

        {record.freeText ? <p className="prose">{record.freeText}</p> : null}
      </section>

      <div className="form-actions">
        <Link to={`/records/${record.id}/clone`} className="btn btn-ghost">
          复刻
        </Link>
        <button type="button" className="btn btn-danger" onClick={handleDelete}>
          删除
        </button>
      </div>
    </div>
  );
}
