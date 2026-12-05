import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, PageHeader, Segmented, StatusBadge } from '../components/ui';
import { CountryFlag, countryKey } from '../components/flags';
import { OriginMap } from '../components/OriginMap';
import { PHOTOS, Photo, beanPhoto } from '../components/photos';
import { BeanImage } from '../components/BeanImage';
import { SpendPanel } from '../components/SpendPanel';
import { useStore } from '../data/store';
import { restDays, todayISO } from '../domain/format';
import { sortRecordsNewestFirst } from '../domain/filters';
import { BEAN_STATUSES, type BeanStatus } from '../domain/types';
import SettingsSheet from './SettingsSheet';

type StatusFilter = '全部' | BeanStatus;

const STATUS_ORDER: Record<BeanStatus, number> = { 养豆中: 0, 最佳赏味: 1, 已喝完: 2 };
const STATUS_FILTERS = ['全部', ...BEAN_STATUSES] as const;

export default function BeansPage() {
  const { data } = useStore();
  const [status, setStatus] = useState<StatusFilter>('全部');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const today = todayISO();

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

  const hero = useMemo(() => {
    const bean = [...data.beans].sort((a, b) =>
      (b.roastDate || '').localeCompare(a.roastDate || ''),
    )[0];
    const record = bean
      ? sortRecordsNewestFirst(data.records.filter((item) => item.beanId === bean.id))[0]
      : undefined;
    return { bean, record };
  }, [data.beans, data.records]);

  const heroFlavors = (
    hero.record && hero.record.flavorTags.length > 0
      ? hero.record.flavorTags
      : [hero.bean?.country, hero.bean?.process, hero.bean?.roastLevel].filter(
          (value): value is string => Boolean(value),
        )
  ).slice(0, 4);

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
        <div className="poster-left">
          <span className="poster-brand">咖啡小计</span>
          <p className="poster-eyebrow">Coffee &amp; Journal</p>
          <h2 className="poster-headline">
            {hero.bean ? hero.bean.name : '今天的豆子，慢慢喝'}
          </h2>
          <span className="poster-rule" aria-hidden="true" />
          <p className="poster-copy">慢一点，让风味在光影里醒来。</p>
          <ul className="poster-flavors">
            {heroFlavors.length > 0 ? (
              heroFlavors.map((tag) => <li key={tag}>{tag}</li>)
            ) : (
              <li>NO.391</li>
            )}
          </ul>
          <Link to="/records/new" className="poster-cta">
            记一杯 ↗
          </Link>
        </div>
        <div className="poster-arches">
          <span className="poster-arch">
            <Photo
              src={
                hero.bean && hero.bean.photo !== ''
                  ? hero.bean.photo
                  : hero.bean
                    ? beanPhoto(hero.bean.roastLevel)
                    : PHOTOS.bag
              }
              alt={hero.bean ? `${hero.bean.name} 的豆子照片` : '咖啡豆'}
              className="poster-photo"
              loading="eager"
            />
          </span>
          <span className="poster-arch poster-arch-second">
            <Photo
              src={PHOTOS.heroBrew}
              alt="手冲咖啡"
              className="poster-photo"
              loading="eager"
            />
          </span>
        </div>
        <footer className="poster-foot">
          <span>
            {[hero.bean?.country, hero.bean?.region].filter(Boolean).join(' · ') ||
              'COFFEE JOURNAL'}
          </span>
          <span>
            {[
              hero.bean?.process,
              hero.bean && hero.bean.altitudeM !== null ? `${hero.bean.altitudeM} M` : null,
            ]
              .filter(Boolean)
              .join(' · ') || today}
          </span>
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
        <section className="card map-panel">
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
        <div className="bean-stack">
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
                    <StatusBadge status={bean.status} />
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
