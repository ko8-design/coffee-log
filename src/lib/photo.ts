const MAX_EDGE = 1600;
const MIN_EDGE = 640;
const SCALES = [1, 0.85, 0.72, 0.61, 0.52, 0.44] as const;
const QUALITIES = [0.82, 0.72, 0.62, 0.52, 0.44] as const;

export const PHOTO_TARGET_BYTES = 80 * 1024;

/** Scale a pair of edges so the longest one fits `maxEdge`; never upscales, never returns 0. */
export function fitWithin(width: number, height: number, maxEdge: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { width: Math.max(1, Math.ceil(width)), height: Math.max(1, Math.ceil(height)) };
  }
  const scale = maxEdge / longest;
  return { width: Math.max(1, Math.ceil(width * scale)), height: Math.max(1, Math.ceil(height * scale)) };
}

/** `82 KB` / `1.2 MB` style, for size labels in UI copy. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${Math.max(0, Math.round(bytes))} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

async function decodeImage(file: File): Promise<DecodedImage> {
  try {
    const bitmap = await createImageBitmap(file);
    return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
  } catch {
    // HEIC and other formats Safari decodes through <img> but not createImageBitmap.
    const url = URL.createObjectURL(file);
    const image = new Image();
    try {
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error('图片解码失败'));
        image.src = url;
      });
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    }
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  }
}

/** Shrink one ladder step, keeping the short edge at or above MIN_EDGE while it still fits the base. */
function ladderStep(base: { width: number; height: number }, scale: number): { width: number; height: number } {
  const width = Math.max(1, Math.round(base.width * scale));
  const height = Math.max(1, Math.round(base.height * scale));
  const shortEdge = Math.min(width, height);
  const baseShortEdge = Math.min(base.width, base.height);
  if (shortEdge >= MIN_EDGE || baseShortEdge <= MIN_EDGE) return { width, height };
  const boost = MIN_EDGE / shortEdge;
  return { width: Math.max(1, Math.round(width * boost)), height: Math.max(1, Math.round(height * boost)) };
}

function toJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', quality);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('读取压缩结果失败'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Compress a photo to a JPEG data URL at or under `targetBytes` when achievable.
 * Runs entirely on-device: decode, downscale through a ladder of sizes, then a
 * ladder of JPEG qualities, keeping the first result that fits.
 */
export async function compressPhoto(file: File, targetBytes = PHOTO_TARGET_BYTES): Promise<string> {
  const decoded = await decodeImage(file);
  try {
    const base = fitWithin(decoded.width, decoded.height, MAX_EDGE);
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('画布不可用');
    let smallest: Blob | null = null;
    for (const scale of SCALES) {
      const step = ladderStep(base, scale);
      canvas.width = step.width;
      canvas.height = step.height;
      context.drawImage(decoded.source, 0, 0, step.width, step.height);
      for (const quality of QUALITIES) {
        const blob = await toJpegBlob(canvas, quality);
        if (!blob) continue;
        if (blob.size <= targetBytes) return await blobToDataUrl(blob);
        if (!smallest || blob.size < smallest.size) smallest = blob;
      }
    }
    if (!smallest) throw new Error('压缩失败');
    return await blobToDataUrl(smallest);
  } finally {
    decoded.release();
  }
}
