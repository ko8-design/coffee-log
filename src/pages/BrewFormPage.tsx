import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { EmptyState, Field, Notice, PageHeader } from '../components/ui';
import { PourTimeline } from '../components/PourTimeline';
import { useStore } from '../data/store';
import { sortRecordsNewestFirst } from '../domain/filters';
import { ratioOf, ratioWater, restDays, todayISO } from '../domain/format';
import { autoTotal, clampScore } from '../domain/scoring';
import {
  EQUIPMENT_CATEGORIES,
  SCORE_DIMENSIONS,
  type Bean,
  type BrewInput,
  type BrewRecord,
  type Equipment,
  type EquipmentCategory,
  type ScoreDimension,
  type Scores,
} from '../domain/types';

type Mode = 'new' | 'edit' | 'clone';

interface PourRow {
  waterMl: string;
  atSec: string;
}

interface BrewFormState {
  beanId: string;
  brewedAt: string;
  doseG: string;
  waterMl: string;
  ratio: string;
  waterTempC: string;
  grindSetting: string;
  grinderId: string;
  dripperId: string;
  filterPaperId: string;
  pours: PourRow[];
  totalTimeSec: string;
  kettleId: string;
  scaleId: string;
  notes: string;
  aromaDry: string;
  aromaWet: string;
  flavorMidTemp: string;
  flavorLowTemp: string;
  flavorTags: string[];
  scores: Scores;
  manualTotal: string | null;
  freeText: string;
  fillFromLast: boolean;
}

const PRESET_TAGS = [
  '花香',
  '茉莉',
  '柑橘',
  '佛手柑',
  '莓果',
  '葡萄',
  '青苹果',
  '热带水果',
  '蜂蜜',
  '焦糖',
  '坚果',
  '可可',
  '红茶',
  '木质',
  '烟熏',
  '发酵',
  '酒香',
  '草本',
];

const EQUIPMENT_FIELD = {
  磨豆机: 'grinderId',
  壶: 'kettleId',
  秤: 'scaleId',
  滤杯: 'dripperId',
  滤纸: 'filterPaperId',
} as const satisfies Record<
  EquipmentCategory,
  'grinderId' | 'kettleId' | 'scaleId' | 'dripperId' | 'filterPaperId'
>;

function defaultScores(): Scores {
  return {
    酸质: 5,
    甜感: 5,
    苦: 5,
    Body: 5,
    余韵: 5,
    平衡: 5,
  };
}

function blankForm(beanId: string): BrewFormState {
  return {
    beanId,
    brewedAt: todayISO(),
    doseG: '',
    waterMl: '',
    ratio: '',
    waterTempC: '',
    grindSetting: '',
    grinderId: '',
    dripperId: '',
    filterPaperId: '',
    pours: [],
    totalTimeSec: '',
    kettleId: '',
    scaleId: '',
    notes: '',
    aromaDry: '',
    aromaWet: '',
    flavorMidTemp: '',
    flavorLowTemp: '',
    flavorTags: [],
    scores: defaultScores(),
    manualTotal: null,
    freeText: '',
    fillFromLast: false,
  };
}

function fromRecord(record: BrewRecord): BrewFormState {
  return {
    beanId: record.beanId,
    brewedAt: record.brewedAt,
    doseG: String(record.doseG),
    waterMl: String(record.waterMl),
    ratio: record.ratio > 0 ? String(record.ratio) : '',
    waterTempC: record.waterTempC > 0 ? String(record.waterTempC) : '',
    grindSetting: record.grindSetting,
    grinderId: record.grinderId ?? '',
    dripperId: record.dripperId ?? '',
    filterPaperId: record.filterPaperId ?? '',
    pours: record.pours.map((pour) => ({ waterMl: String(pour.waterMl), atSec: String(pour.atSec) })),
    totalTimeSec: record.totalTimeSec > 0 ? String(record.totalTimeSec) : '',
    kettleId: record.kettleId ?? '',
    scaleId: record.scaleId ?? '',
    notes: record.notes,
    aromaDry: record.aromaDry,
    aromaWet: record.aromaWet,
    flavorMidTemp: record.flavorMidTemp,
    flavorLowTemp: record.flavorLowTemp,
    flavorTags: [...record.flavorTags],
    scores: { ...record.scores },
    manualTotal: record.manualTotal === null ? null : String(record.manualTotal),
    freeText: record.freeText,
    fillFromLast: false,
  };
}

function applyParams(base: BrewFormState, record: BrewRecord): BrewFormState {
  return {
    ...base,
    doseG: String(record.doseG),
    waterMl: String(record.waterMl),
    ratio: record.ratio > 0 ? String(record.ratio) : '',
    waterTempC: record.waterTempC > 0 ? String(record.waterTempC) : '',
    grindSetting: record.grindSetting,
    grinderId: record.grinderId ?? '',
    dripperId: record.dripperId ?? '',
    filterPaperId: record.filterPaperId ?? '',
    pours: record.pours.map((pour) => ({ waterMl: String(pour.waterMl), atSec: String(pour.atSec) })),
    totalTimeSec: record.totalTimeSec > 0 ? String(record.totalTimeSec) : '',
    kettleId: record.kettleId ?? '',
    scaleId: record.scaleId ?? '',
  };
}

function clearParams(base: BrewFormState): BrewFormState {
  return {
    ...base,
    doseG: '',
    waterMl: '',
    ratio: '',
    waterTempC: '',
    grindSetting: '',
    grinderId: '',
    dripperId: '',
    filterPaperId: '',
    pours: [],
    totalTimeSec: '',
    kettleId: '',
    scaleId: '',
  };
}

function equipmentDefaults(
  equipment: Equipment[],
): Pick<BrewFormState, 'grinderId' | 'kettleId' | 'scaleId' | 'dripperId' | 'filterPaperId'> {
  const pick = (category: EquipmentCategory): string =>
    equipment.find((item) => item.category === category && item.isDefault)?.id ?? '';
  return {
    grinderId: pick('磨豆机'),
    kettleId: pick('壶'),
    scaleId: pick('秤'),
    dripperId: pick('滤杯'),
    filterPaperId: pick('滤纸'),
  };
}

function buildInitialState(args: {
  mode: Mode;
  record: BrewRecord | undefined;
  beans: Bean[];
  records: BrewRecord[];
  equipment: Equipment[];
  requestedBeanId: string;
}): BrewFormState {
  const { mode, record, beans, records, equipment, requestedBeanId } = args;

  if (record && mode !== 'new') {
    const state = fromRecord(record);
    return mode === 'clone' ? { ...state, brewedAt: todayISO(), fillFromLast: false } : state;
  }

  const newest = sortRecordsNewestFirst(records);
  const activeBeans = beans.filter((bean) => bean.status !== '已喝完');
  const requestedValid = requestedBeanId !== '' && beans.some((bean) => bean.id === requestedBeanId);
  const newestBeanId =
    newest[0] && activeBeans.some((bean) => bean.id === newest[0].beanId) ? newest[0].beanId : '';
  const beanId = requestedValid ? requestedBeanId : newestBeanId || activeBeans[0]?.id || '';
  const base: BrewFormState = { ...blankForm(beanId), ...equipmentDefaults(equipment) };
  if (!beanId) return base;

  const last = newest.find((item) => item.beanId === beanId);
  return last ? { ...applyParams(base, last), fillFromLast: true } : base;
}

export default function BrewFormPage() {
  const { data, addRecord, updateRecord } = useStore();
  const params = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const recordId = params.id;
  const mode: Mode = recordId ? (location.pathname.endsWith('/clone') ? 'clone' : 'edit') : 'new';
  const record = recordId ? data.records.find((item) => item.id === recordId) : undefined;

  const [form, setForm] = useState<BrewFormState>(() =>
    buildInitialState({
      mode,
      record,
      beans: data.beans,
      records: data.records,
      equipment: data.equipment,
      requestedBeanId: searchParams.get('beanId') ?? '',
    }),
  );
  const [customTag, setCustomTag] = useState('');
  const [error, setError] = useState('');

  if (recordId && !record) {
    return (
      <div className="page">
        <PageHeader title="冲煮记录" backTo="/records" />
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

  const bean = data.beans.find((item) => item.id === form.beanId);
  const selectableBeans = data.beans.filter(
    (item) => item.status !== '已喝完' || item.id === form.beanId,
  );
  const poursTotal = form.pours.reduce((sum, pour) => sum + (Number(pour.waterMl) || 0), 0);
  const previewPours = form.pours
    .map((pour) => ({ waterMl: Number(pour.waterMl) || 0, atSec: Number(pour.atSec) || 0 }))
    .filter((pour) => pour.waterMl > 0 || pour.atSec > 0);
  const tagOptions = [...PRESET_TAGS, ...form.flavorTags.filter((tag) => !PRESET_TAGS.includes(tag))];
  const backTo =
    mode === 'new' ? (form.beanId ? `/beans/${form.beanId}` : '/records') : `/records/${record?.id ?? ''}`;
  const title = mode === 'edit' ? '编辑记录' : mode === 'clone' ? '复刻记录' : '记一次';

  const lastRecordFor = (beanId: string): BrewRecord | undefined =>
    sortRecordsNewestFirst(data.records.filter((item) => item.beanId === beanId))[0];

  const changeBean = (beanId: string) => {
    setForm((current) => {
      const next = { ...current, beanId };
      if (!current.fillFromLast) return next;
      const last = lastRecordFor(beanId);
      return last ? applyParams(next, last) : clearParams(next);
    });
  };

  const toggleFill = (checked: boolean) => {
    setForm((current) => {
      if (!checked) return { ...clearParams(current), fillFromLast: false };
      const last = lastRecordFor(current.beanId);
      return last
        ? { ...applyParams(current, last), fillFromLast: true }
        : { ...current, fillFromLast: true };
    });
  };

  const changeDose = (value: string) => {
    setForm((current) => {
      const dose = Number(value);
      const water = Number(current.waterMl);
      const next: BrewFormState = { ...current, doseG: value };
      if (dose > 0 && water > 0) next.ratio = String(ratioOf(dose, water));
      return next;
    });
  };

  const changeWater = (value: string) => {
    setForm((current) => {
      const dose = Number(current.doseG);
      const water = Number(value);
      const next: BrewFormState = { ...current, waterMl: value };
      if (dose > 0 && water > 0) next.ratio = String(ratioOf(dose, water));
      return next;
    });
  };

  const changeRatio = (value: string) => {
    setForm((current) => {
      const dose = Number(current.doseG);
      const ratio = Number(value);
      const next: BrewFormState = { ...current, ratio: value };
      if (dose > 0 && ratio > 0) next.waterMl = String(ratioWater(dose, ratio));
      return next;
    });
  };

  const selectEquipment = (category: EquipmentCategory, id: string) => {
    setForm((current) => {
      const next: BrewFormState = { ...current };
      const field = EQUIPMENT_FIELD[category];
      next[field] = next[field] === id ? '' : id;
      return next;
    });
  };

  const addPour = () => {
    setForm((current) => ({ ...current, pours: [...current.pours, { waterMl: '', atSec: '' }] }));
  };

  const updatePour = (index: number, key: 'waterMl' | 'atSec', value: string) => {
    setForm((current) => ({
      ...current,
      pours: current.pours.map((pour, pourIndex) => {
        if (pourIndex !== index) return pour;
        return key === 'waterMl' ? { ...pour, waterMl: value } : { ...pour, atSec: value };
      }),
    }));
  };

  const removePour = (index: number) => {
    setForm((current) => ({
      ...current,
      pours: current.pours.filter((_, pourIndex) => pourIndex !== index),
    }));
  };

  const setScore = (dimension: ScoreDimension, value: number) => {
    setForm((current) => ({ ...current, scores: { ...current.scores, [dimension]: value } }));
  };

  const toggleTag = (tag: string) => {
    setForm((current) => ({
      ...current,
      flavorTags: current.flavorTags.includes(tag)
        ? current.flavorTags.filter((item) => item !== tag)
        : [...current.flavorTags, tag],
    }));
  };

  const addCustomTag = () => {
    const tag = customTag.trim();
    if (!tag) return;
    setForm((current) =>
      current.flavorTags.includes(tag)
        ? current
        : { ...current, flavorTags: [...current.flavorTags, tag] },
    );
    setCustomTag('');
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();

    if (!form.beanId || !data.beans.some((item) => item.id === form.beanId)) {
      setError('请先选择一支豆子。');
      return;
    }
    const doseG = Number(form.doseG);
    const waterMl = Number(form.waterMl);
    const waterTempC = Number(form.waterTempC);
    if (!(doseG > 0)) {
      setError('粉量要大于 0。');
      return;
    }
    if (!(waterMl > 0)) {
      setError('注水量要大于 0。');
      return;
    }
    if (!(waterTempC > 0 && waterTempC <= 100)) {
      setError('水温填写 1 到 100 之间的数字。');
      return;
    }

    const pours = form.pours
      .map((pour) => ({ waterMl: Number(pour.waterMl), atSec: Math.max(0, Number(pour.atSec) || 0) }))
      .filter((pour) => Number.isFinite(pour.waterMl) && pour.waterMl > 0);

    let manualTotal: number | null = null;
    if (form.manualTotal !== null && form.manualTotal.trim() !== '') {
      const parsed = Number(form.manualTotal);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 10) {
        setError('总分要在 0 到 10 之间，或恢复自动。');
        return;
      }
      manualTotal = clampScore(parsed);
    }

    const scores: Scores = { ...form.scores };
    SCORE_DIMENSIONS.forEach((dimension) => {
      scores[dimension] = clampScore(scores[dimension]);
    });

    const input: BrewInput = {
      beanId: form.beanId,
      brewedAt: form.brewedAt || todayISO(),
      doseG,
      waterMl,
      ratio: ratioOf(doseG, waterMl),
      waterTempC,
      grindSetting: form.grindSetting.trim(),
      grinderId: form.grinderId || null,
      dripperId: form.dripperId || null,
      filterPaperId: form.filterPaperId || null,
      pours,
      totalTimeSec: Math.max(0, Number(form.totalTimeSec) || 0),
      kettleId: form.kettleId || null,
      scaleId: form.scaleId || null,
      notes: form.notes.trim(),
      aromaDry: form.aromaDry.trim(),
      aromaWet: form.aromaWet.trim(),
      flavorMidTemp: form.flavorMidTemp.trim(),
      flavorLowTemp: form.flavorLowTemp.trim(),
      flavorTags: form.flavorTags,
      scores,
      manualTotal,
      freeText: form.freeText.trim(),
    };

    if (mode === 'edit' && record) {
      updateRecord(record.id, input);
      navigate(`/records/${record.id}`, { replace: true });
    } else {
      const created = addRecord(input);
      navigate(`/records/${created.id}`, { replace: true });
    }
  };

  const shownTotal =
    form.manualTotal === null
      ? autoTotal(form.scores).toFixed(1)
      : form.manualTotal.trim() === ''
        ? '—'
        : Number(form.manualTotal).toFixed(1);

  return (
    <div className="page">
      <PageHeader
        title={title}
        subtitle={bean ? `${bean.name}，${bean.status}` : '选择豆子后开始记录'}
        backTo={backTo}
      />

      {data.beans.length === 0 ? (
        <Notice>
          还没有豆子。先
          <Link className="text-link" to="/beans/new">
            建立一支豆子
          </Link>
          ，再记录冲煮。
        </Notice>
      ) : selectableBeans.length === 0 ? (
        <Notice>
          豆子都已标为喝完。先
          <Link className="text-link" to="/beans/new">
            新增一支
          </Link>
          ，再记录冲煮。
        </Notice>
      ) : null}

      {mode === 'new' ? (
        <label className="toggle-row card">
          <span>
            <strong>按上次填充</strong>
            <span className="muted">带入最近一泡的参数和器材</span>
          </span>
          <input type="checkbox" checked={form.fillFromLast} onChange={(event) => toggleFill(event.target.checked)} />
        </label>
      ) : null}

      <form className="form" onSubmit={submit}>
        <section className="card form-section">
          <h2>豆子</h2>
          <div className="form-grid">
            <Field
              label="选择豆子"
              wide
              hint={
                bean
                  ? `烘焙 ${bean.roastDate || '—'}　${bean.roastLevel}　已养 ${
                      restDays(bean.roastDate) ?? '—'
                    } 天`
                  : undefined
              }
            >
              <div className="inline-control">
                <select
                  className="input"
                  name="beanId"
                  value={form.beanId}
                  onChange={(event) => changeBean(event.target.value)}
                >
                  <option value="">选择豆子</option>
                  {selectableBeans.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                      {item.roaster ? `，${item.roaster}` : ''}
                    </option>
                  ))}
                </select>
                <Link to="/beans/new" className="btn btn-ghost btn-small">
                  新建
                </Link>
              </div>
            </Field>
          </div>
        </section>

        <section className="card form-section">
          <h2>冲煮</h2>
          <div className="form-grid">
            <Field label="冲煮日期">
              <input
                className="input"
                type="date"
                name="brewedAt"
                value={form.brewedAt}
                onChange={(event) => setForm((current) => ({ ...current, brewedAt: event.target.value }))}
              />
            </Field>
            <Field label="粉量（克）">
              <input
                className="input"
                type="number"
                min={0}
                step="0.1"
                inputMode="decimal"
                name="doseG"
                value={form.doseG}
                onChange={(event) => changeDose(event.target.value)}
                placeholder="15"
              />
            </Field>
            <Field label="注水量（毫升）">
              <input
                className="input"
                type="number"
                min={0}
                step="1"
                inputMode="decimal"
                name="waterMl"
                value={form.waterMl}
                onChange={(event) => changeWater(event.target.value)}
                placeholder="240"
              />
            </Field>
            <Field label="粉水比" hint="1 比多少，改它会同步注水量">
              <input
                className="input"
                type="number"
                min={0}
                step="0.1"
                inputMode="decimal"
                name="ratio"
                value={form.ratio}
                onChange={(event) => changeRatio(event.target.value)}
                placeholder="16"
              />
            </Field>
            <Field label="水温（摄氏度）">
              <input
                className="input"
                type="number"
                min={0}
                max={100}
                step="1"
                inputMode="decimal"
                name="waterTempC"
                value={form.waterTempC}
                onChange={(event) => setForm((current) => ({ ...current, waterTempC: event.target.value }))}
                placeholder="92"
              />
            </Field>
            <Field label="研磨刻度">
              <input
                className="input"
                name="grindSetting"
                value={form.grindSetting}
                onChange={(event) => setForm((current) => ({ ...current, grindSetting: event.target.value }))}
                placeholder="C40 22 格"
              />
            </Field>
            <Field label="总时长（秒）">
              <input
                className="input"
                type="number"
                min={0}
                step="1"
                inputMode="numeric"
                name="totalTimeSec"
                value={form.totalTimeSec}
                onChange={(event) => setForm((current) => ({ ...current, totalTimeSec: event.target.value }))}
                placeholder="150"
              />
            </Field>
          </div>

          <div className="field field-wide">
            <span className="field-label">分段注水</span>
            <PourTimeline
              pours={previewPours}
              totalTimeSec={Number(form.totalTimeSec) || 0}
              emptyHint="填上每一段的水量和时间，这里会显示注水节拍"
            />
            {form.pours.map((pour, index) => (
              <div className="pour-row" key={index}>
                <span className="pour-index">{index + 1}</span>
                <input
                  className="input input-small"
                  type="number"
                  min={0}
                  inputMode="decimal"
                  name={`pour-water-${index}`}
                  placeholder="水量 ml"
                  value={pour.waterMl}
                  onChange={(event) => updatePour(index, 'waterMl', event.target.value)}
                />
                <input
                  className="input input-small"
                  type="number"
                  min={0}
                  inputMode="decimal"
                  name={`pour-time-${index}`}
                  placeholder="时间 秒"
                  value={pour.atSec}
                  onChange={(event) => updatePour(index, 'atSec', event.target.value)}
                />
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`删除第 ${index + 1} 段`}
                  onClick={() => removePour(index)}
                >
                  ×
                </button>
              </div>
            ))}
            <div className="pour-actions">
              <button type="button" className="btn btn-ghost btn-small" onClick={addPour}>
                添加一段
              </button>
              {poursTotal > 0 ? <span className="field-hint">分段合计 {poursTotal} ml</span> : null}
            </div>
          </div>

          <Field label="冲煮笔记" wide>
            <textarea
              className="input textarea"
              rows={3}
              name="notes"
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
              placeholder="水流、闷蒸、调整想法"
            />
          </Field>
        </section>

        <section className="card form-section">
          <h2>器材</h2>
          {EQUIPMENT_CATEGORIES.map((category) => {
            const items = data.equipment.filter((item) => item.category === category);
            const selected = form[EQUIPMENT_FIELD[category]];
            return (
              <div className="equip-row" key={category}>
                <span className="equip-label">{category}</span>
                <div className="chips">
                  {items.length === 0 ? (
                    <span className="field-hint">还没有{category}</span>
                  ) : (
                    items.map((item) => (
                      <button
                        type="button"
                        key={item.id}
                        className={selected === item.id ? 'chip active' : 'chip'}
                        onClick={() => selectEquipment(category, item.id)}
                      >
                        {[item.brand, item.model].filter(Boolean).join(' ') || '未命名'}
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
          <Link to="/equipment" className="text-link">
            管理器具
          </Link>
        </section>

        <section className="card form-section">
          <h2>品鉴</h2>
          <div className="form-grid">
            <Field label="干香">
              <input
                className="input"
                name="aromaDry"
                value={form.aromaDry}
                onChange={(event) => setForm((current) => ({ ...current, aromaDry: event.target.value }))}
                placeholder="研磨后的香气"
              />
            </Field>
            <Field label="湿香">
              <input
                className="input"
                name="aromaWet"
                value={form.aromaWet}
                onChange={(event) => setForm((current) => ({ ...current, aromaWet: event.target.value }))}
                placeholder="注水后的香气"
              />
            </Field>
            <Field label="中温风味">
              <input
                className="input"
                name="flavorMidTemp"
                value={form.flavorMidTemp}
                onChange={(event) =>
                  setForm((current) => ({ ...current, flavorMidTemp: event.target.value }))
                }
                placeholder="温度降下来后的风味"
              />
            </Field>
            <Field label="低温风味">
              <input
                className="input"
                name="flavorLowTemp"
                value={form.flavorLowTemp}
                onChange={(event) =>
                  setForm((current) => ({ ...current, flavorLowTemp: event.target.value }))
                }
                placeholder="接近室温时的风味"
              />
            </Field>
          </div>

          <div className="field field-wide">
            <span className="field-label">风味标签</span>
            <div className="chips">
              {tagOptions.map((tag) => (
                <button
                  type="button"
                  key={tag}
                  className={form.flavorTags.includes(tag) ? 'chip active' : 'chip'}
                  onClick={() => toggleTag(tag)}
                >
                  {tag}
                </button>
              ))}
            </div>
            <div className="inline-control">
              <input
                className="input"
                value={customTag}
                onChange={(event) => setCustomTag(event.target.value)}
                placeholder="自定义风味"
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    addCustomTag();
                  }
                }}
              />
              <button type="button" className="btn btn-ghost btn-small" onClick={addCustomTag}>
                添加
              </button>
            </div>
          </div>

          <div className="sliders">
            {SCORE_DIMENSIONS.map((dimension) => (
              <div className="slider-row" key={dimension}>
                <span className="slider-label">{dimension}</span>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.5}
                  value={form.scores[dimension]}
                  onChange={(event) => setScore(dimension, Number(event.target.value))}
                  aria-label={`${dimension} 评分`}
                />
                <span className="slider-value">{form.scores[dimension].toFixed(1)}</span>
              </div>
            ))}
          </div>

          <div className="total-row">
            <div>
              <span className="field-label">总分</span>
              <div className="total-display">
                <strong className="score-big">{shownTotal}</strong>
                <span className="field-hint">{form.manualTotal === null ? '六维均值' : '手动覆盖'}</span>
              </div>
            </div>
            {form.manualTotal === null ? (
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={() => setForm((current) => ({ ...current, manualTotal: autoTotal(current.scores).toFixed(1) }))}
              >
                手动调整
              </button>
            ) : (
              <div className="manual-total">
                <input
                  className="input input-small"
                  type="number"
                  min={0}
                  max={10}
                  step="0.1"
                  inputMode="decimal"
                  name="manualTotal"
                  value={form.manualTotal}
                  onChange={(event) => setForm((current) => ({ ...current, manualTotal: event.target.value }))}
                  aria-label="手动总分"
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  onClick={() => setForm((current) => ({ ...current, manualTotal: null }))}
                >
                  恢复自动
                </button>
              </div>
            )}
          </div>

          <Field label="品鉴自由文字" wide>
            <textarea
              className="input textarea"
              rows={3}
              name="freeText"
              value={form.freeText}
              onChange={(event) => setForm((current) => ({ ...current, freeText: event.target.value }))}
              placeholder="甜感、酸质、余韵的变化"
            />
          </Field>
        </section>

        {error ? <Notice tone="error">{error}</Notice> : null}

        <div className="form-actions">
          <Link className="btn btn-ghost" to={backTo}>
            取消
          </Link>
          <button type="submit" className="btn btn-primary">
            保存记录
          </button>
        </div>
      </form>
    </div>
  );
}
