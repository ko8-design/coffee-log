import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { EmptyState, Field, Notice, PageHeader } from '../components/ui';
import { useStore } from '../data/store';
import { todayISO } from '../domain/format';
import {
  EQUIPMENT_CATEGORIES,
  type EquipmentCategory,
  type EquipmentInput,
} from '../domain/types';

interface EquipmentFormState {
  category: EquipmentCategory;
  brand: string;
  model: string;
  purchasedDate: string;
  isDefault: boolean;
}

export default function EquipmentFormPage() {
  const { data, addEquipment, updateEquipment, deleteEquipment } = useStore();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const existing = id ? data.equipment.find((item) => item.id === id) : undefined;
  const preset = searchParams.get('category');
  const initialCategory = EQUIPMENT_CATEGORIES.find((category) => category === preset) ?? '磨豆机';

  const [form, setForm] = useState<EquipmentFormState>(() =>
    existing
      ? {
          category: existing.category,
          brand: existing.brand,
          model: existing.model,
          purchasedDate: existing.purchasedDate,
          isDefault: existing.isDefault,
        }
      : {
          category: initialCategory,
          brand: '',
          model: '',
          purchasedDate: todayISO(),
          isDefault: false,
        },
  );
  const [error, setError] = useState('');

  if (id && !existing) {
    return (
      <div className="page">
        <PageHeader title="编辑器材" backTo="/equipment" />
        <EmptyState
          title="找不到这件器材"
          hint="它可能已经被删除。"
          action={
            <Link className="btn btn-primary" to="/equipment">
              回到器具页
            </Link>
          }
        />
      </div>
    );
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!form.brand.trim() && !form.model.trim()) {
      setError('品牌或型号至少填一个。');
      return;
    }
    const input: EquipmentInput = {
      category: form.category,
      brand: form.brand.trim(),
      model: form.model.trim(),
      purchasedDate: form.purchasedDate,
      isDefault: form.isDefault,
    };
    if (existing) {
      updateEquipment(existing.id, input);
    } else {
      addEquipment(input);
    }
    navigate('/equipment', { replace: true });
  };

  const handleDelete = () => {
    if (!existing) return;
    if (!window.confirm('删除这件器材？引用它的冲煮记录会保留，但不再显示器材名。')) return;
    deleteEquipment(existing.id);
    navigate('/equipment', { replace: true });
  };

  return (
    <div className="page">
      <PageHeader
        title={existing ? '编辑器材' : '新增器材'}
        subtitle={existing ? [existing.brand, existing.model].filter(Boolean).join(' ') : '归档常用的冲煮器具'}
        backTo="/equipment"
      />

      <form className="form" onSubmit={submit}>
        <section className="card form-section">
          <h2>器材信息</h2>
          <div className="form-grid">
            <Field label="类别">
              <select
                className="input"
                name="category"
                value={form.category}
                onChange={(event) =>
                  setForm((current) => ({ ...current, category: event.target.value as EquipmentCategory }))
                }
              >
                {EQUIPMENT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="品牌">
              <input
                className="input"
                name="brand"
                value={form.brand}
                onChange={(event) => setForm((current) => ({ ...current, brand: event.target.value }))}
                placeholder="Comandante"
              />
            </Field>
            <Field label="型号">
              <input
                className="input"
                name="model"
                value={form.model}
                onChange={(event) => setForm((current) => ({ ...current, model: event.target.value }))}
                placeholder="C40 MK4"
              />
            </Field>
            <Field label="购入日期">
              <input
                className="input"
                type="date"
                name="purchasedDate"
                value={form.purchasedDate}
                onChange={(event) =>
                  setForm((current) => ({ ...current, purchasedDate: event.target.value }))
                }
              />
            </Field>
          </div>

          <label className="toggle-row toggle-row-plain">
            <span>
              <strong>设为默认</strong>
              <span className="muted">同类器材只保留一个默认</span>
            </span>
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(event) => setForm((current) => ({ ...current, isDefault: event.target.checked }))}
            />
          </label>
        </section>

        {error ? <Notice tone="error">{error}</Notice> : null}

        <div className="form-actions">
          {existing ? (
            <button type="button" className="btn btn-danger" onClick={handleDelete}>
              删除
            </button>
          ) : (
            <Link className="btn btn-ghost" to="/equipment">
              取消
            </Link>
          )}
          <button type="submit" className="btn btn-primary">
            {existing ? '保存修改' : '保存器材'}
          </button>
        </div>
      </form>
    </div>
  );
}
