const STRIPES = (() => {
  let seed = 20261205;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const stripes: Array<{
    x: number;
    width: number;
    y: number;
    height: number;
    tone: 'a' | 'b';
    opacity: number;
  }> = [];

  let x = -30;
  while (x < 1030) {
    const width = 5 + Math.round(random() * 26);
    const gap = 10 + Math.round(random() * 30);
    stripes.push({
      x,
      width,
      y: random() < 0.3 ? -20 : Math.round(random() * 180),
      height: 520 + Math.round(random() * 520),
      tone: random() < 0.62 ? 'a' : 'b',
      opacity: 0.12 + random() * 0.28,
    });
    x += width + gap;
  }

  return stripes;
})();

export function PageStripes() {
  return (
    <svg
      className="page-stripes"
      viewBox="0 0 1000 1000"
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter id="stripe-blur" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <linearGradient id="stripe-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.42" stopColor="#ffffff" stopOpacity="0.6" />
          <stop offset="0.85" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <mask id="stripe-mask">
          <rect width="1000" height="1000" fill="url(#stripe-fade)" />
        </mask>
      </defs>

      <g filter="url(#stripe-blur)" mask="url(#stripe-mask)">
        {STRIPES.map((stripe, index) => (
          <rect
            key={index}
            x={stripe.x}
            y={stripe.y}
            width={stripe.width}
            height={stripe.height}
            className={stripe.tone === 'a' ? 'stripe-a' : 'stripe-b'}
            opacity={stripe.opacity}
          />
        ))}
      </g>
    </svg>
  );
}
