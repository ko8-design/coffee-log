const WIDTH = 1000;
const HEIGHT = 1500;
const STEP = 12;
const LINES = 36;
const TAU = Math.PI * 2;

// 同一个平滑高度场：所有线都是它的等值线，因此互不相交，
// 线距由场的纵向梯度决定，粗细随线距变化。
function field(x: number, y: number): number {
  const u = x / WIDTH;
  const t = y / HEIGHT;
  const amp = 45 + 70 * t;
  return (
    y -
    (0.18 * y * y) / HEIGHT +
    amp * Math.sin(TAU * 1.5 * u + 0.6 + 0.28 * t) +
    amp * 0.36 * Math.sin(TAU * 2.9 * u - 1.1 + 0.34 * t) +
    amp * 0.12 * Math.sin(TAU * 4.4 * u + 2.5 - 0.4 * t) +
    20 * Math.sin(TAU * 0.55 * t + 0.9) * Math.sin(TAU * 0.5 * u + 0.3)
  );
}

function solveY(x: number, level: number): number {
  let y = level;
  for (let i = 0; i < 6; i++) {
    const value = field(x, y) - level;
    const slope = field(x, y + 0.5) - field(x, y - 0.5);
    if (Math.abs(slope) < 0.08) break;
    y -= value / slope;
    if (y < -300) y = -300;
    else if (y > HEIGHT + 300) y = HEIGHT + 300;
  }
  return y;
}

const WAVE_PATHS = (() => {
  let min = Infinity;
  let max = -Infinity;
  for (let x = 0; x <= WIDTH; x += 50) {
    for (let y = -120; y <= HEIGHT + 120; y += 50) {
      const value = field(x, y);
      if (value < min) min = value;
      if (value > max) max = value;
    }
  }
  const step = (max - min) / LINES;

  const paths: string[] = [];
  for (let index = 0; index < LINES; index++) {
    const level = min + step * (index + 0.5);
    const top: string[] = [];
    const bottom: string[] = [];
    let lowest = Infinity;
    let highest = -Infinity;

    for (let x = 0; x <= WIDTH; x += STEP) {
      const y = solveY(x, level);
      const slope = field(x, y + 0.5) - field(x, y - 0.5);
      const spacing = step / Math.max(0.15, slope);
      const u = x / WIDTH;
      const width =
        Math.min(22, Math.max(2.8, spacing * 0.32)) *
        (0.82 + 0.32 * Math.sin(TAU * 0.7 * u + 1.3)) *
        (0.85 + 0.3 * Math.max(0, y / HEIGHT));
      if (y < lowest) lowest = y;
      if (y > highest) highest = y;
      top.push(`${x},${(y - width / 2).toFixed(1)}`);
      bottom.push(`${x},${(y + width / 2).toFixed(1)}`);
    }

    if (lowest > HEIGHT + 200 || highest < -200) continue;
    paths.push(`M${top.join('L')}L${bottom.reverse().join('L')}Z`);
  }
  return paths;
})();

export function PageWaves() {
  return (
    <svg
      className="page-waves"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
      focusable="false"
    >
      {WAVE_PATHS.map((path, index) => (
        <path key={index} d={path} className="wave-line" />
      ))}
    </svg>
  );
}
