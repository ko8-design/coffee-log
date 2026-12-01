import { useEffect, useMemo, useRef, useState } from 'react';
import { Sheet } from './ui';
import { drawPoster, type PosterPayload } from '../share/poster';
import { posterFilename } from '../share/builders';
import {
  canCopyImage,
  canShareImage,
  copyPoster,
  savePoster,
  sharePoster,
} from '../share/export';

export function SharePosterSheet({
  open,
  payload,
  onClose,
}: {
  open: boolean;
  payload: PosterPayload;
  onClose: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [busy, setBusy] = useState<'save' | 'share' | 'copy' | null>(null);
  const [status, setStatus] = useState('');

  const filename = useMemo(() => posterFilename(payload), [payload]);
  const shareable = useMemo(() => canShareImage(), []);
  const copyable = useMemo(() => canCopyImage(), []);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawPoster(canvas, payload);
    setStatus('');
    setBusy(null);
  }, [open, payload]);

  const handleSave = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy('save');
    try {
      await savePoster(canvas, filename);
      setStatus('图片已导出，检查下载文件夹');
    } catch {
      setStatus('保存失败，请再试一次');
    } finally {
      setBusy(null);
    }
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy('share');
    const outcome = await sharePoster(canvas, filename, `咖啡小计 · ${payload.bean.name}`);
    if (outcome === 'shared') setStatus('已唤起系统分享');
    else if (outcome === 'unsupported') setStatus('这个浏览器不支持系统分享，保存图片再发送');
    else if (outcome === 'failed') setStatus('分享没有完成，可以保存图片再发送');
    setBusy(null);
  };

  const handleCopy = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy('copy');
    const ok = await copyPoster(canvas);
    setStatus(ok ? '海报已复制，可以直接粘贴发送' : '复制失败，请保存图片');
    setBusy(null);
  };

  return (
    <Sheet open={open} title="分享海报" onClose={onClose}>
      <div className="poster-frame">
        <canvas
          ref={canvasRef}
          className="poster-canvas"
          role="img"
          aria-label={`${payload.bean.name} 的咖啡海报`}
        />
      </div>
      <p className="poster-meta">1080 × 1440 PNG · 手机上也可以长按图片保存</p>
      <div className="poster-actions">
        <button type="button" className="btn btn-primary" onClick={handleSave} disabled={busy !== null}>
          {busy === 'save' ? '正在导出…' : '保存图片'}
        </button>
        {shareable ? (
          <button type="button" className="btn btn-ghost" onClick={handleShare} disabled={busy !== null}>
            系统分享
          </button>
        ) : null}
        {copyable ? (
          <button type="button" className="btn btn-ghost" onClick={handleCopy} disabled={busy !== null}>
            复制图片
          </button>
        ) : null}
      </div>
      <p className="poster-status" role="status">
        {status}
      </p>
    </Sheet>
  );
}
