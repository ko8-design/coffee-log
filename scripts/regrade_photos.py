#!/usr/bin/env python3
"""重调照片色温：把暖橙/琥珀色相整体旋进靛紫—品红区间，保留青绿与金属高光。

只改色相，不动明度与构图；暖色边缘做软过渡，避免出现色相断层。
用法: python3 scripts/regrade_photos.py <out_dir> <file...>
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image

WARM_LOW = -20.0   # 暖色区下限（等价于 340°）
WARM_HIGH = 152.0  # 暖色区上限（含黄绿，避免与青绿背景出现断层）
EDGE = 62.0        # 软过渡宽度（度）
TARGET_AT_LOW = 281.0
TARGET_AT_HIGH = 275.0
SAT_SCALE = 0.30   # 暖区重新上色时压饱和，得到雾面薰衣草而非荧光品红


def rgb_to_hsv(rgb: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    maxc = rgb.max(axis=-1)
    minc = rgb.min(axis=-1)
    delta = maxc - minc

    hue = np.zeros_like(maxc)
    safe = delta > 1e-6
    rmax = safe & (maxc == r)
    gmax = safe & (maxc == g) & ~rmax
    bmax = safe & ~rmax & ~gmax

    hue[rmax] = np.mod((g[rmax] - b[rmax]) / delta[rmax], 6.0)
    hue[gmax] = (b[gmax] - r[gmax]) / delta[gmax] + 2.0
    hue[bmax] = (r[bmax] - g[bmax]) / delta[bmax] + 4.0
    hue *= 60.0

    sat = np.where(maxc > 1e-6, delta / np.maximum(maxc, 1e-6), 0.0)
    return hue, np.clip(sat, 0.0, 1.0), maxc


def hsv_to_rgb(hue: np.ndarray, sat: np.ndarray, val: np.ndarray) -> np.ndarray:
    h = np.mod(hue, 360.0) / 60.0
    sector = np.floor(h).astype(np.int32) % 6
    f = h - np.floor(h)
    p = val * (1.0 - sat)
    q = val * (1.0 - sat * f)
    t = val * (1.0 - sat * (1.0 - f))

    out = np.empty(hue.shape + (3,), dtype=np.float32)
    conditions = [
        (sector == 0, (val, t, p)),
        (sector == 1, (q, val, p)),
        (sector == 2, (p, val, t)),
        (sector == 3, (p, q, val)),
        (sector == 4, (t, p, val)),
        (sector == 5, (val, p, q)),
    ]
    for cond, (rr, gg, bb) in conditions:
        out[cond] = np.stack([rr[cond], gg[cond], bb[cond]], axis=-1)
    return out


def regrade(path: Path, dest: Path) -> None:
    image = Image.open(path).convert("RGB")
    rgb = np.asarray(image, dtype=np.float32) / 255.0
    hue, sat, val = rgb_to_hsv(rgb)

    # 折回 [-180, 180]，让 335° 这类红紫也落进暖色区
    signed = np.where(hue > 180.0, hue - 360.0, hue)
    inside = (signed >= WARM_LOW) & (signed <= WARM_HIGH)
    u = np.clip((signed - WARM_LOW) / (WARM_HIGH - WARM_LOW), 0.0, 1.0)
    target = TARGET_AT_LOW + u * (TARGET_AT_HIGH - TARGET_AT_LOW)

    # 软过渡：越靠暖色区边缘，改动越轻
    fade_in = np.clip((signed - WARM_LOW) / EDGE, 0.0, 1.0)
    fade_out = np.clip((WARM_HIGH - signed) / EDGE, 0.0, 1.0)
    weight = np.where(inside, np.minimum(fade_in, fade_out), 0.0)
    weight *= np.clip(sat * 6.0, 0.0, 1.0)  # 接近中性灰的像素不动

    delta = np.mod(target - hue + 540.0, 360.0) - 180.0
    new_hue = hue + weight * delta
    new_sat = sat * (1.0 - weight * (1.0 - SAT_SCALE))

    out = hsv_to_rgb(new_hue, new_sat, val)
    dest.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.clip(out * 255.0 + 0.5, 0, 255).astype(np.uint8)).save(
        dest, quality=90, subsampling=1, optimize=True
    )
    changed = float(weight.mean() * 100.0)
    print(f"{path.name} -> {dest}  (warm pixels {changed:.1f}%)")


def main() -> None:
    args = sys.argv[1:]
    if len(args) < 2:
        raise SystemExit("usage: regrade_photos.py <out_dir> <file...>")
    out_dir = Path(args[0])
    for name in args[1:]:
        src = Path(name)
        regrade(src, out_dir / src.name)


if __name__ == "__main__":
    main()
