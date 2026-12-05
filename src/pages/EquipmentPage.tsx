import { Link } from 'react-router-dom';
import { EmptyState, PageHeader } from '../components/ui';
import { equipmentPhoto, Photo } from '../components/photos';
import { useStore } from '../data/store';
import { EQUIPMENT_CATEGORIES } from '../domain/types';

export default function EquipmentPage() {
  const { data, setEquipmentDefault } = useStore();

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
          return (
            <section className="section" key={category}>
              <div className="section-head is-centered">
                <h2>{category}</h2>
                <span className="muted">{items.length} 件</span>
                <Link
                  className="text-link"
                  to={`/equipment/new?category=${encodeURIComponent(category)}`}
                >
                  添加{category}
                </Link>
              </div>
              {items.length === 0 ? (
                <p className="muted group-empty">还没有{category}</p>
              ) : (
                <div className="equip-stack">
                  {items.map((item) => (
                    <div className="equip-item" key={item.id}>
                      <span className="equip-icon">
                        <Photo
                          src={equipmentPhoto(category)}
                          alt={category}
                          className="equip-photo"
                        />
                      </span>
                      <Link to={`/equipment/${item.id}/edit`} className="equip-main">
                        <strong>{[item.brand, item.model].filter(Boolean).join(' ') || '未命名器材'}</strong>
                        <span className="muted">
                          {item.purchasedDate ? `购入 ${item.purchasedDate}` : '未填购入日期'}
                        </span>
                      </Link>
                      <label className="switch" aria-label="设为该类默认器材">
                        <input
                          type="checkbox"
                          checked={item.isDefault}
                          onChange={(event) => setEquipmentDefault(item.id, event.target.checked)}
                        />
                        <span />
                      </label>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
