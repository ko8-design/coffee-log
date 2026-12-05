import { Link } from 'react-router-dom';
import { EmptyState, PageHeader } from '../components/ui';
import { EquipIcon } from '../components/equipmentIcons';
import { equipmentPhoto, Photo } from '../components/photos';
import { useStore } from '../data/store';
import { restDays, todayISO } from '../domain/format';
import { EQUIPMENT_CATEGORIES, type Equipment, type EquipmentCategory } from '../domain/types';

type Layout = 'feature' | 'arch' | 'pill' | 'grid' | 'receipt';

const LAYOUT: Record<EquipmentCategory, Layout> = {
  磨豆机: 'feature',
  壶: 'arch',
  秤: 'pill',
  滤杯: 'grid',
  滤纸: 'receipt',
};

const TONE: Record<EquipmentCategory, string> = {
  磨豆机: 'tone-peri',
  壶: 'tone-lime',
  秤: 'tone-sun',
  滤杯: 'tone-orchid',
  滤纸: 'tone-lav',
};

function nameOf(item: Equipment): string {
  return [item.brand, item.model].filter(Boolean).join(' ') || '未命名器材';
}

function ageOf(item: Equipment, today: string): string {
  if (!item.purchasedDate) return '未填购入日期';
  const days = restDays(item.purchasedDate, today);
  return days === null ? '未填购入日期' : `已用 ${days} 天`;
}

function purchaseOf(item: Equipment, today: string): string {
  if (!item.purchasedDate) return '未填购入日期';
  return `${item.purchasedDate} · ${ageOf(item, today)}`;
}

function DefaultSwitch({
  item,
  onChange,
}: {
  item: Equipment;
  onChange: (id: string, checked: boolean) => void;
}) {
  return (
    <label className="switch" aria-label={`把 ${nameOf(item)} 设为默认`}>
      <input
        type="checkbox"
        checked={item.isDefault}
        onChange={(event) => onChange(item.id, event.target.checked)}
      />
      <span />
    </label>
  );
}

function EquipHead({ category, count }: { category: EquipmentCategory; count: number }) {
  return (
    <div className="equip-head">
      <span className={`equip-head-icon ${TONE[category]}`} aria-hidden="true">
        <EquipIcon category={category} />
      </span>
      <h2>{category}</h2>
      <span className="equip-count">{count} 件</span>
      <Link
        className="text-link"
        to={`/equipment/new?category=${encodeURIComponent(category)}`}
      >
        添加
      </Link>
    </div>
  );
}

export default function EquipmentPage() {
  const { data, setEquipmentDefault } = useStore();
  const today = todayISO();

  return (
    <div className="page">
      <PageHeader
        title="器具"
        subtitle={`${data.equipment.length} 件`}
        actions={
          <Link to="/equipment/new" className="btn btn-primary btn-small">
            新增
          </Link>
        }
      />

      {data.equipment.length === 0 ? (
        <EmptyState
          title="还没有器材"
          hint="把常用的磨豆机、壶、秤、滤杯和滤纸记进来，冲煮表单里可以直接选。"
          action={
            <Link to="/equipment/new" className="btn btn-primary">
              新增器材
            </Link>
          }
        />
      ) : (
        EQUIPMENT_CATEGORIES.map((category) => {
          const items = data.equipment.filter((item) => item.category === category);

          if (items.length === 0) {
            return (
              <section className="equip-section" key={category}>
                <EquipHead category={category} count={0} />
                <div className="equip-empty">
                  <span className={`equip-empty-icon ${TONE[category]}`} aria-hidden="true">
                    <EquipIcon category={category} />
                  </span>
                  <span>还没有{category}</span>
                </div>
              </section>
            );
          }

          if (LAYOUT[category] === 'feature') {
            return (
              <section className="equip-feature" key={category}>
                <EquipHead category={category} count={items.length} />
                <div className="equip-feature-list">
                  {items.map((item) => (
                    <div className="equip-feature-item" key={item.id}>
                      <span className="equip-feature-photo">
                        <Photo src={equipmentPhoto(category)} alt={category} className="equip-photo" />
                      </span>
                      <div className="equip-feature-body">
                        <Link to={`/equipment/${item.id}/edit`} className="equip-feature-name">
                          {nameOf(item)}
                        </Link>
                        <span className="equip-feature-meta">{purchaseOf(item, today)}</span>
                        <div className="equip-feature-foot">
                          <span className="equip-kicker">{item.isDefault ? '默认' : '备用'}</span>
                          <DefaultSwitch item={item} onChange={setEquipmentDefault} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (LAYOUT[category] === 'arch') {
            return (
              <section className="equip-arch-block" key={category}>
                <EquipHead category={category} count={items.length} />
                <div className={items.length === 1 ? 'equip-arch-row is-single' : 'equip-arch-row'}>
                  {items.map((item) => (
                    <div className="equip-arch-item" key={item.id}>
                      <span className="equip-arch-photo">
                        <Photo src={equipmentPhoto(category)} alt={category} className="equip-photo" />
                      </span>
                      <div className="equip-arch-body">
                        <Link to={`/equipment/${item.id}/edit`} className="equip-arch-name">
                          {nameOf(item)}
                        </Link>
                        <span className="equip-arch-meta">{ageOf(item, today)}</span>
                        <DefaultSwitch item={item} onChange={setEquipmentDefault} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (LAYOUT[category] === 'pill') {
            return (
              <section className="equip-section" key={category}>
                <EquipHead category={category} count={items.length} />
                <div className="equip-pill-list">
                  {items.map((item) => (
                    <div className="equip-pill" key={item.id}>
                      <span className="equip-pill-photo">
                        <Photo src={equipmentPhoto(category)} alt={category} className="equip-photo" />
                      </span>
                      <Link to={`/equipment/${item.id}/edit`} className="equip-pill-name">
                        {nameOf(item)}
                      </Link>
                      <span className="equip-pill-meta">{ageOf(item, today)}</span>
                      <DefaultSwitch item={item} onChange={setEquipmentDefault} />
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (LAYOUT[category] === 'grid') {
            return (
              <section className="equip-section" key={category}>
                <EquipHead category={category} count={items.length} />
                <div className="equip-grid">
                  {items.map((item) => (
                    <div className="equip-grid-card" key={item.id}>
                      <span className="equip-grid-photo">
                        <Photo src={equipmentPhoto(category)} alt={category} className="equip-photo" />
                      </span>
                      <div className="equip-grid-body">
                        <Link to={`/equipment/${item.id}/edit`} className="equip-grid-name">
                          {nameOf(item)}
                        </Link>
                        <div className="equip-grid-foot">
                          <span>{ageOf(item, today)}</span>
                          <DefaultSwitch item={item} onChange={setEquipmentDefault} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          return (
            <section className="equip-section equip-receipt" key={category}>
              <EquipHead category={category} count={items.length} />
              <div className="equip-receipt-list">
                {items.map((item) => (
                  <div className="equip-receipt-row" key={item.id}>
                    <span className="equip-receipt-photo">
                      <Photo src={equipmentPhoto(category)} alt={category} className="equip-photo" />
                    </span>
                    <div className="equip-receipt-body">
                      <Link to={`/equipment/${item.id}/edit`} className="equip-receipt-name">
                        {nameOf(item)}
                      </Link>
                      <span className="equip-receipt-meta">{ageOf(item, today)}</span>
                    </div>
                    <span className="equip-receipt-tag">消耗品</span>
                    <DefaultSwitch item={item} onChange={setEquipmentDefault} />
                  </div>
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
