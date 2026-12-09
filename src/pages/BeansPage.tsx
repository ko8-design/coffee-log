import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, PageHeader, Segmented, StatusBadge, StatusDot } from '../components/ui';
import { CountryFlag, countryKey } from '../components/flags';
import { OriginMap } from '../components/OriginMap';
import { HomeMascot } from '../components/HomeMascot';
import { BeanImage } from '../components/BeanImage';
import { SpendPanel } from '../components/SpendPanel';
import { useStore } from '../data/store';
import { restDays, todayISO } from '../domain/format';
import { BEAN_STATUSES, type Bean, type BeanStatus } from '../domain/types';
import SettingsSheet from './SettingsSheet';

type StatusFilter = '全部' | BeanStatus;

const STATUS_ORDER: Record<BeanStatus, number> = { 养豆中: 0, 最佳赏味: 1, 已喝完: 2 };
const STATUS_FILTERS = ['全部', ...BEAN_STATUSES] as const;

export default function BeansPage() {
  const { data, updateBean } = useStore();
  const [status, setStatus] = useState<StatusFilter>('全部');
  const [statusMenu, setStatusMenu] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const today = todayISO();

  useEffect(() => {
    if (statusMenu === null) return;
    const close = () => setStatusMenu(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [statusMenu]);

  const changeStatus = (bean: Bean, next: BeanStatus) => {
    const { id, createdAt, updatedAt, ...input } = bean;
    updateBean(id, { ...input, status: next });
    setStatusMenu(null);
  };

  const beans = useMemo(
    () =>
      [...data.beans]
        .filter((bean) => status === '全部' || bean.status === status)
        .sort(
          (a, b) =>
            STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || b.roastDate.localeCompare(a.roastDate),
        ),
    [data.beans, status],
  );

  const originCount = useMemo(
    () => new Set(data.beans.map((bean) => countryKey(bean.country)).filter(Boolean)).size,
    [data.beans],
  );

  const heroBean = useMemo(
    () =>
      [...data.beans].sort((a, b) => (b.roastDate || '').localeCompare(a.roastDate || ''))[0],
    [data.beans],
  );

  const heroMeta = [heroBean?.country, heroBean?.process].filter(Boolean).join(' · ');

  return (
    <div className="page">
      <PageHeader
        title="豆仓"
        subtitle={`${data.beans.length} 支豆子　${data.records.length} 次冲煮`}
        actions={
          <>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setSettingsOpen(true)}>
              设置
            </button>
            <Link to="/beans/new" className="btn btn-primary btn-small">
              新增
            </Link>
          </>
        }
      />

      <section className="home-hero" aria-label="咖啡海报">
        <div className="home-hero-top">
          <span className="home-hero-brand">咖啡小计</span>
          <span className="home-hero-en">Coffee Journal</span>
        </div>
        <h2 className="home-hero-title">{heroBean ? heroBean.name : '今天喝一杯'}</h2>
        <p className="home-hero-line">
          慢一点，风味才醒。
          <em>Slow down · Sip well</em>
        </p>
        <HomeMascot />
        <footer className="home-hero-foot">
          <span>{heroMeta || '还没有豆子'}</span>
          <Link to="/records/new" className="home-hero-cta">
            记一杯 ↗
          </Link>
        </footer>
      </section>

      <section className="hud-strip" aria-label="豆仓概览">
        <div className="hud-stat">
          <span className="hud-label">豆子</span>
          <strong className="hud-value">{data.beans.length}</strong>
        </div>
        <div className="hud-stat">
          <span className="hud-label">冲煮</span>
          <strong className="hud-value">{data.records.length}</strong>
        </div>
        <div className="hud-stat">
          <span className="hud-label">产地</span>
          <strong className="hud-value">{originCount}</strong>
        </div>
        <div className="hud-stat">
          <span className="hud-label">器具</span>
          <strong className="hud-value">{data.equipment.length}</strong>
        </div>
      </section>

      <SpendPanel beans={data.beans} />

      {data.beans.length > 0 ? (
        <section className="map-panel">
          <div className="panel-head">
            <h2>产地地图</h2>
            <span className="panel-count">{originCount} 个产地</span>
          </div>
          <OriginMap beans={data.beans} />
        </section>
      ) : null}

      <Segmented
        options={STATUS_FILTERS}
        value={status}
        onChange={setStatus}
        ariaLabel="按状态筛选豆子"
      />

      {beans.length === 0 ? (
        <EmptyState
          title={data.beans.length === 0 ? '豆仓还是空的' : '这个状态下没有豆子'}
          hint={
            data.beans.length === 0
              ? '先放进第一袋豆子，之后每次冲煮都会挂在它下面。'
              : '换个状态看看，或新增一支豆子。'
          }
          action={
            <Link to="/beans/new" className="btn btn-primary">
              新增豆子
            </Link>
          }
        />
      ) : (
        <div className={`bean-stack${statusMenu !== null ? ' is-menu-open' : ''}`}>
          {beans.map((bean) => {
            const days = restDays(bean.roastDate, today);
            return (
              <Link to={`/beans/${bean.id}`} className="bean-row" key={bean.id}>
                <div className="bean-thumb">
                  <BeanImage bean={bean} className="thumb-photo" />
                  <span className="thumb-roast">{bean.roastLevel}</span>
                </div>

                <div className="bean-card-body">
                  <div className="bean-card-head">
                    <div>
                      <h2>{bean.name}</h2>
                      <p className="muted">{bean.roaster || '未填写烘焙商'}</p>
                    </div>
                    <div className="bean-status">
                      <button
                        type="button"
                        className="bean-status-toggle"
                        aria-haspopup="listbox"
                        aria-expanded={statusMenu === bean.id}
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          setStatusMenu(statusMenu === bean.id ? null : bean.id);
                        }}
                      >
                        <StatusBadge status={bean.status} />
                        <span className="bean-status-caret" aria-hidden="true">
                          ▾
                        </span>
                      </button>
                      {statusMenu === bean.id ? (
                        <div className="bean-status-menu" role="listbox" aria-label="选择豆子状态">
                          {BEAN_STATUSES.map((option) => (
                            <button
                              key={option}
                              type="button"
                              role="option"
                              aria-selected={option === bean.status}
                              className={`bean-status-option${option === bean.status ? ' is-current' : ''}`}
                              onClick={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                changeStatus(bean, option);
                              }}
                            >
                              <StatusDot status={option} />
                              {option}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <p className="bean-origin">
                    <CountryFlag country={bean.country} />
                    <span>
                      {[bean.country, bean.region].filter(Boolean).join('　') || '还没有产地信息'}
                    </span>
                  </p>

                  <div className="bean-tags">
                    {bean.process ? <span className="tag">{bean.process}</span> : null}
                    {bean.variety ? <span className="tag">{bean.variety}</span> : null}
                    <span className="tag">{bean.roastLevel}</span>
                  </div>

                  <div className="bean-foot">
                    <span>烘焙 {bean.roastDate || '—'}</span>
                    <span>{bean.weightG === null ? '克数未填' : `${bean.weightG} g`}</span>
                    <span>{days === null ? '—' : `养 ${days} 天`}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
