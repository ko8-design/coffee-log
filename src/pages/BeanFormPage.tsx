import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmptyState, Field, Notice, PageHeader } from '../components/ui';
import { useStore } from '../data/store';
import { todayISO } from '../domain/format';
import {
  BEAN_STATUSES,
  ROAST_LEVELS,
  type Bean,
  type BeanInput,
  type BeanStatus,
  type RoastLevel,
} from '../domain/types';

interface BeanFormState {
  name: string;
  roaster: string;
  country: string;
  region: string;
  altitude: string;
  variety: string;
  process: string;
  roastLevel: RoastLevel;
  roastDate: string;
  purchasedDate: string;
  price: string;
  weight: string;
  status: BeanStatus;
  notes: string;
}

function emptyForm(): BeanFormState {
  return {
    name: '',
    roaster: '',
    country: '',
    region: '',
    altitude: '',
    variety: '',
    process: '',
    roastLevel: '极浅',
    roastDate: todayISO(),
    purchasedDate: todayISO(),
    price: '',
    weight: '',
    status: '养豆中',
    notes: '',
  };
}

function toForm(bean: Bean): BeanFormState {
  return {
    name: bean.name,
    roaster: bean.roaster,
    country: bean.country,
    region: bean.region,
    altitude: bean.altitudeM === null ? '' : String(bean.altitudeM),
    variety: bean.variety,
    process: bean.process,
    roastLevel: bean.roastLevel,
    roastDate: bean.roastDate,
    purchasedDate: bean.purchasedDate,
    price: bean.price === null ? '' : String(bean.price),
    weight: bean.weightG === null ? '' : String(bean.weightG),
    status: bean.status,
    notes: bean.notes,
  };
}

function optionalNumber(value: string): number | null {
  if (value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : null;
}

export default function BeanFormPage() {
  const { data, addBean, updateBean } = useStore();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const existing = id ? data.beans.find((bean) => bean.id === id) : undefined;
  const [form, setForm] = useState<BeanFormState>(() => (existing ? toForm(existing) : emptyForm()));
  const [error, setError] = useState('');

  if (id && !existing) {
    return (
      <div className="page">
        <PageHeader title="编辑豆子" backTo="/beans" />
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

  const set = <K extends keyof BeanFormState>(key: K, value: BeanFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError('豆子名称不能为空。');
      return;
    }

    const input: BeanInput = {
      name: form.name.trim(),
      roaster: form.roaster.trim(),
      country: form.country.trim(),
      region: form.region.trim(),
      altitudeM: optionalNumber(form.altitude),
      variety: form.variety.trim(),
      process: form.process.trim(),
      roastLevel: form.roastLevel,
      roastDate: form.roastDate,
      purchasedDate: form.purchasedDate,
      price: optionalNumber(form.price),
      weightG: optionalNumber(form.weight),
      status: form.status,
      notes: form.notes.trim(),
    };

    if (existing) {
      updateBean(existing.id, input);
      navigate(`/beans/${existing.id}`, { replace: true });
    } else {
      const created = addBean(input);
      navigate(`/beans/${created.id}`, { replace: true });
    }
  };

  return (
    <div className="page">
      <PageHeader
        title={existing ? '编辑豆子' : '新增豆子'}
        subtitle={existing ? existing.name : '先记下豆子的来历和烘焙信息'}
        backTo={existing ? `/beans/${existing.id}` : '/beans'}
      />

      <form className="form" onSubmit={submit}>
        <section className="card form-section">
          <h2>基本信息</h2>
          <div className="form-grid">
            <Field label="名称">
              <input
                className="input"
                name="name"
                value={form.name}
                onChange={(event) => set('name', event.target.value)}
                placeholder="豆子名或批次名"
                required
              />
            </Field>
            <Field label="烘焙商">
              <input
                className="input"
                name="roaster"
                value={form.roaster}
                onChange={(event) => set('roaster', event.target.value)}
                placeholder="烘焙坊名称"
              />
            </Field>
          </div>
        </section>

        <section className="card form-section">
          <h2>产地与处理</h2>
          <div className="form-grid">
            <Field label="国家">
              <input
                className="input"
                name="country"
                value={form.country}
                onChange={(event) => set('country', event.target.value)}
                placeholder="埃塞俄比亚"
              />
            </Field>
            <Field label="产区">
              <input
                className="input"
                name="region"
                value={form.region}
                onChange={(event) => set('region', event.target.value)}
                placeholder="耶加雪菲"
              />
            </Field>
            <Field label="海拔（米）">
              <input
                className="input"
                type="number"
                min={0}
                inputMode="numeric"
                name="altitude"
                value={form.altitude}
                onChange={(event) => set('altitude', event.target.value)}
                placeholder="1900"
              />
            </Field>
            <Field label="品种">
              <input
                className="input"
                name="variety"
                value={form.variety}
                onChange={(event) => set('variety', event.target.value)}
                placeholder="Heirloom"
              />
            </Field>
            <Field label="处理法" wide>
              <input
                className="input"
                name="process"
                value={form.process}
                onChange={(event) => set('process', event.target.value)}
                placeholder="水洗、日晒、蜜处理、厌氧等"
              />
            </Field>
          </div>
        </section>

        <section className="card form-section">
          <h2>烘焙与库存</h2>
          <div className="form-grid">
            <Field label="烘焙度">
              <select
                className="input"
                name="roastLevel"
                value={form.roastLevel}
                onChange={(event) => set('roastLevel', event.target.value as RoastLevel)}
              >
                {ROAST_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="烘焙日期">
              <input
                className="input"
                type="date"
                name="roastDate"
                value={form.roastDate}
                onChange={(event) => set('roastDate', event.target.value)}
              />
            </Field>
            <Field label="入豆日期">
              <input
                className="input"
                type="date"
                name="purchasedDate"
                value={form.purchasedDate}
                onChange={(event) => set('purchasedDate', event.target.value)}
              />
            </Field>
            <Field label="价格（元）">
              <input
                className="input"
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                name="price"
                value={form.price}
                onChange={(event) => set('price', event.target.value)}
                placeholder="98"
              />
            </Field>
            <Field label="买入克数（克）">
              <input
                className="input"
                type="number"
                min={0}
                inputMode="numeric"
                name="weight"
                value={form.weight}
                onChange={(event) => set('weight', event.target.value)}
                placeholder="200"
              />
            </Field>
            <Field label="状态" wide>
              <select
                className="input"
                name="status"
                value={form.status}
                onChange={(event) => set('status', event.target.value as BeanStatus)}
              >
                {BEAN_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </section>

        <section className="card form-section">
          <h2>备注</h2>
          <Field label="备注" wide>
            <textarea
              className="input textarea"
              rows={3}
              name="notes"
              value={form.notes}
              onChange={(event) => set('notes', event.target.value)}
              placeholder="购买渠道、风味预期、冲煮想法"
            />
          </Field>
        </section>

        {error ? <Notice tone="error">{error}</Notice> : null}

        <div className="form-actions">
          <Link className="btn btn-ghost" to={existing ? `/beans/${existing.id}` : '/beans'}>
            取消
          </Link>
          <button type="submit" className="btn btn-primary">
            {existing ? '保存修改' : '保存豆子'}
          </button>
        </div>
      </form>
    </div>
  );
}
