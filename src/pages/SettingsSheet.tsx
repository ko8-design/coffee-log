import { useRef, useState, type ChangeEvent } from 'react';
import { Field, Notice, Sheet } from '../components/ui';
import { clearAiKey, loadAiKey, saveAiKey } from '../ai/recognize';
import { useStore } from '../data/store';
import { APP_VERSION, serializeData } from '../data/storage';
import { formatBytes } from '../lib/photo';
import { reloadWithLatest } from '../lib/updateCheck';

export default function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, importData, clearAll } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aiKey, setAiKey] = useState(() => loadAiKey());
  const [keyDraft, setKeyDraft] = useState(() => loadAiKey());
  const photoBeans = data.beans.filter((bean) => bean.photo !== '');
  const photoBytes = photoBeans.reduce((sum, bean) => sum + bean.photo.length * 0.75, 0);

  const saveKey = () => {
    const key = keyDraft.trim();
    if (key === '') return;
    saveAiKey(key);
    setAiKey(key);
    setError(null);
    setMessage('已保存识别 Key。');
  };

  const clearKey = () => {
    clearAiKey();
    setAiKey('');
    setKeyDraft('');
    setError(null);
    setMessage('已清除识别 Key。');
  };

  const download = () => {
    const blob = new Blob([serializeData(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `coffee-log-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setError(null);
    setMessage('已导出当前数据。');
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!window.confirm('导入会覆盖当前全部数据，继续吗？')) return;
    try {
      const text = await file.text();
      const importError = importData(text);
      if (importError) {
        setMessage(null);
        setError(importError);
      } else {
        setError(null);
        setMessage('导入完成。');
      }
    } catch {
      setMessage(null);
      setError('读取文件失败。');
    }
  };

  const handleClear = () => {
    if (!window.confirm('清空所有豆子、冲煮记录和器材？此操作不可撤销，请先导出备份。')) return;
    clearAll();
    setError(null);
    setMessage('已清空本地数据。');
  };

  return (
    <Sheet open={open} title="设置" onClose={onClose}>
      <div className="settings-block">
        <p className="muted">数据只保存在这个浏览器的本地存储里，清理站点数据会丢失记录。</p>
        <div className="settings-counts">
          <span>{data.beans.length} 支豆子</span>
          <span>{data.records.length} 条冲煮记录</span>
          <span>{data.equipment.length} 件器材</span>
          <span>{photoBeans.length} 支豆子有照片</span>
          {photoBeans.length > 0 ? <span>照片共约 {formatBytes(photoBytes)}</span> : null}
        </div>
        <p className="muted">豆子照片会包含在 JSON 备份里，并占用浏览器存储空间。</p>
      </div>

      {message ? <Notice>{message}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      <div className="settings-block">
        <Field label="识别 Key">
          <input
            className="input"
            type="password"
            name="aiKey"
            value={keyDraft}
            onChange={(event) => setKeyDraft(event.target.value)}
            placeholder={aiKey === '' ? '尚未保存，拍照识别不可用' : '已保存，输入可替换'}
          />
        </Field>
        <div className="recognize-key-row">
          <button type="button" className="btn btn-primary" disabled={keyDraft.trim() === ''} onClick={saveKey}>
            保存
          </button>
          <button type="button" className="btn btn-ghost" disabled={aiKey === ''} onClick={clearKey}>
            清除
          </button>
        </div>
        <p className="muted">
          识别 Key 只保存在这台设备的本地存储，不会包含在导出的 JSON 备份里。拍照识别时，照片只会发送到
          api.agnes-ai.cn 用于识别，不会被保存。
        </p>
      </div>

      <div className="settings-actions">
        <button type="button" className="btn btn-ghost btn-block" onClick={reloadWithLatest}>
          刷新到最新版本
        </button>
        <button type="button" className="btn btn-ghost btn-block" onClick={download}>
          导出 JSON 备份
        </button>
        <button type="button" className="btn btn-ghost btn-block" onClick={() => fileRef.current?.click()}>
          从 JSON 导入
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden-input"
          onChange={handleFile}
        />
        <button type="button" className="btn btn-danger btn-block" onClick={handleClear}>
          清空所有数据
        </button>
      </div>

      <p className="settings-version">咖啡小计 v{APP_VERSION}</p>
      <p className="settings-version muted">第一版只做本地记录，没有账号与同步。</p>
    </Sheet>
  );
}
