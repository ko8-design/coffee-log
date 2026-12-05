const WIDTH = 1000;
const HEIGHT = 1500;
const STEP = 16;
const LINES = 28;

const WAVE_PATHS = (() => {
  let seed = 20261205;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const paths: string[] = [];
  for (let index = 0; index < LINES; index++) {
    const baseY = -40 + (index * (HEIGHT + 80)) / (LINES - 1);
    const depth = Math.max(0, baseY / HEIGHT);
    const amplitude = 20 + depth * 120 + random() * 24;
    const f1 = 0.7 + random() * 1.1;
    const f2 = 2 + random() * 1.8;
    const f3 = 3.6 + random() * 2.8;
    const p1 = random() * Math.PI * 2;
    const p2 = random() * Math.PI * 2;
    const p3 = random() * Math.PI * 2;
    const baseWidth = (5 + random() * 11) * (0.6 + depth * 1.3);
    const fw = 0.6 + random() * 1.6;
    const pw = random() * Math.PI * 2;

    const top: string[] = [];
    const bottom: string[] = [];
    for (let x = 0; x <= WIDTH; x += STEP) {
      const t = x / WIDTH;
      const y =
        baseY +
        amplitude * Math.sin(t * Math.PI * 2 * f1 + p1) +
        amplitude * 0.42 * Math.sin(t * Math.PI * 2 * f2 + p2) +
        amplitude * 0.18 * Math.sin(t * Math.PI * 2 * f3 + p3);
      const width = baseWidth * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * Math.PI * 2 * fw + pw)));
      top.push(`${x},${(y - width / 2).toFixed(1)}`);
      bottom.push(`${x},${(y + width / 2).toFixed(1)}`);
    }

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
