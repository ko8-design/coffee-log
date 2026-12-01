import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmptyState, Field, Notice, PageHeader } from '../components/ui';
import {
  applyExtract,
  loadAiKey,
  recognizeBeanPhoto,
  saveAiKey,
  type RecognizeFailure,
} from '../ai/recognize';
import { useStore } from '../data/store';
import { todayISO } from '../domain/format';
import { compressPhoto, formatBytes } from '../lib/photo';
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
  photo: string;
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
    photo: '',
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
    photo: bean.photo,
  };
}

function optionalNumber(value: string): number | null {
  if (value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : null;
}

const FAILURE_TEXT: Record<RecognizeFailure, string> = {
  'missing-key': '还没有保存识别 Key，请在下方填写并保存。',
  auth: '识别 Key 无效，请在设置里重新填写。',
  network: '识别请求失败，请检查网络后重试。',
  http: '识别服务返回错误，请稍后重试。',
  parse: '无法解析识别结果，请重试或换一张更清晰的照片。',
};

interface RecognizeStatus {
  tone: 'info' | 'error';
  text: string;
}

export default function BeanFormPage() {
  const { data, addBean, updateBean } = useStore();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const existing = id ? data.beans.find((bean) => bean.id === id) : undefined;
  const [form, setForm] = useState<BeanFormState>(() => (existing ? toForm(existing) : emptyForm()));
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const beanPhotoInputRef = useRef<HTMLInputElement>(null);
  const [aiKey, setAiKey] = useState(() => loadAiKey());
  const [showKey, setShowKey] = useState(false);
  const [keyDraft, setKeyDraft] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState('');
  const [recognizing, setRecognizing] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [status, setStatus] = useState<RecognizeStatus | null>(null);
  const [roastTouched, setRoastTouched] = useState(false);
  const formRef = useRef(form);
  formRef.current = form;
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
  }, [photoUrl]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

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

  const recognizeCurrent = async (file: File) => {
    if (aiKey.trim() === '') {
      setShowKey(true);
      setStatus({ tone: 'error', text: FAILURE_TEXT['missing-key'] });
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setRecognizing(true);
    setStatus({ tone: 'info', text: '正在识别…' });
    const outcome = await recognizeBeanPhoto(file, aiKey, controller.signal);
    if (controller.signal.aborted) return;
    setRecognizing(false);
    if (!outcome.ok) {
      const detail = outcome.detail && outcome.error !== 'auth' ? `（${outcome.detail}）` : '';
      setStatus({ tone: 'error', text: `${FAILURE_TEXT[outcome.error]}${detail}` });
      return;
    }
    const applied = applyExtract(formRef.current, outcome.data, {
      fillRoastLevel: !existing && !roastTouched,
    });
    setForm((current) => ({ ...current, ...applied.form }));
    if (applied.filled.length === 0 && applied.kept.length === 0) {
      setStatus({ tone: 'info', text: '没有识别到可填入的信息。' });
      return;
    }
    const keptNote = applied.kept.length > 0 ? `（保留了你填写的内容：${applied.kept.join('、')}）` : '';
    setStatus({ tone: 'info', text: `已填入 ${applied.filled.length} 项${keptNote}` });
  };

  const handlePhotoFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setPhotoFile(file);
    setPhotoUrl(URL.createObjectURL(file));
    void recognizeCurrent(file);
  };

  const clearPhoto = () => {
    abortRef.current?.abort();
    setRecognizing(false);
    setPhotoFile(null);
    setPhotoUrl('');
    setStatus(null);
  };

  const handleBeanPhotoFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError(false);
    try {
      const dataUrl = await compressPhoto(file);
      set('photo', dataUrl);
    } catch {
      setPhotoError(true);
    } finally {
      setPhotoBusy(false);
    }
  };

  const clearBeanPhoto = () => {
    set('photo', '');
    setPhotoError(false);
  };

  const saveKey = () => {
    const key = keyDraft.trim();
    if (key === '') return;
    saveAiKey(key);
    setAiKey(key);
    setKeyDraft('');
    setShowKey(false);
    setStatus({ tone: 'info', text: '识别 Key 已保存到这台设备。' });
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
      photo: form.photo,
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
          <h2>拍照识别</h2>
          <p className="field-hint">
            照片只用于这一次识别，不会被保存。不填识别 Key 也能正常记豆，只是没有 AI 识别。
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden-input"
            onChange={handlePhotoFile}
          />
          <div className="recognize-row">
            <button
              type="button"
              className="btn btn-primary"
              disabled={recognizing}
              onClick={() => {
                if (aiKey.trim() === '') {
                  setShowKey(true);
                  setStatus({
                    tone: 'info',
                    text: '拍照识别需要一次性的 API Key，填一次就够；不填也不影响其它功能。',
                  });
                  return;
                }
                fileInputRef.current?.click();
              }}
            >
              {recognizing ? '正在识别…' : '拍照 / 选图识别'}
            </button>
            {photoUrl ? <img className="recognize-preview" src={photoUrl} alt="待识别的豆袋照片" /> : null}
            {photoFile && photoUrl && status?.tone === 'error' && !recognizing ? (
              <button type="button" className="btn btn-ghost" onClick={() => void recognizeCurrent(photoFile)}>
                重试识别
              </button>
            ) : null}
            {photoUrl ? (
              <button type="button" className="btn btn-ghost" disabled={recognizing} onClick={clearPhoto}>
                删除图片
              </button>
            ) : null}
          </div>
          {showKey ? (
            <div className="recognize-key">
              <Field label="识别 Key">
                <input
                  className="input"
                  type="password"
                  name="aiKey"
                  value={keyDraft}
                  onChange={(event) => setKeyDraft(event.target.value)}
                  placeholder="粘贴识别服务的 API Key"
                />
              </Field>
              <button type="button" className="btn btn-primary" disabled={keyDraft.trim() === ''} onClick={saveKey}>
                保存
              </button>
            </div>
          ) : null}
          {status ? <Notice tone={status.tone}>{status.text}</Notice> : null}
        </section>

        <section className="card form-section">
          <h2>豆子照片</h2>
          <p className="field-hint">自动压缩到约 80 KB，保存在本机</p>
          <input
            ref={beanPhotoInputRef}
            type="file"
            accept="image/*"
            className="hidden-input"
            onChange={(event) => void handleBeanPhotoFile(event)}
          />
          <div className="recognize-row">
            <button
              type="button"
              className="btn btn-primary"
              disabled={photoBusy}
              onClick={() => beanPhotoInputRef.current?.click()}
            >
              {photoBusy ? '压缩中…' : '拍照 / 选图'}
            </button>
            {form.photo ? <img className="bean-photo-preview" src={form.photo} alt="豆子照片预览" /> : null}
            {form.photo ? (
              <span className="bean-photo-size">{formatBytes(form.photo.length * 0.75)}</span>
            ) : null}
            {form.photo ? (
              <button type="button" className="btn btn-ghost" disabled={photoBusy} onClick={clearBeanPhoto}>
                删除照片
              </button>
            ) : null}
          </div>
          {photoError ? <Notice tone="error">照片处理失败，请换一张试试。</Notice> : null}
        </section>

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
                onChange={(event) => {
                  set('roastLevel', event.target.value as RoastLevel);
                  setRoastTouched(true);
                }}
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
