export function Score({
  value,
  label,
  size = 'base',
  className,
}: {
  value: string;
  label?: string;
  size?: 'base' | 'lg' | 'xl';
  className?: string;
}) {
  const sizeClass = size === 'base' ? '' : ` score-${size}`;
  return (
    <span className={className ? `score-tag${sizeClass} ${className}` : `score-tag${sizeClass}`}>
      <strong className="score-tag-value">{value}</strong>
      {label ? <span className="score-tag-label">{label}</span> : null}
    </span>
  );
}
