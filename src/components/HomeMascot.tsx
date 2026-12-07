export function HomeMascot() {
  return (
    <svg
      className="home-hero-art"
      viewBox="0 0 320 178"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      <ellipse className="mascot-eye" cx="128" cy="76" rx="33" ry="35" />
      <ellipse className="mascot-eye" cx="192" cy="72" rx="33" ry="35" />
      <circle className="mascot-pupil" cx="138" cy="68" r="15.5" />
      <circle className="mascot-pupil" cx="202" cy="64" r="15.5" />
      <path className="mascot-mouth" d="M104 122 Q 160 168 218 116" />
    </svg>
  );
}
