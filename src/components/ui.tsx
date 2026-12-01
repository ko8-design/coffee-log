import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { PHOTOS, Photo } from './photos';
import { SCORE_DIMENSIONS, type BeanStatus, type Scores, type Trend } from '../domain/types';

export function PageHeader({
  title,
  subtitle,
  backTo,
  actions,
}: {
  title: string;
  subtitle?: string;
  backTo?: string;
  actions?: ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <header className="page-header">
      <div className="page-header-row">
        {backTo ? (
          <button type="button" className="icon-btn" aria-label="返回" onClick={() => navigate(backTo)}>
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M14.5 5.5 8 12l6.5 6.5" />
            </svg>
          </button>
        ) : null}
        <div className="page-title-group">
          <h1 className="page-title">{title}</h1>
          {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
        </div>
        {actions ? <div className="page-actions">{actions}</div> : null}
      </div>
    </header>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
}) {
  return (
    <div className="segmented" role="tablist" aria-label={ariaLabel}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="tab"
          aria-selected={option === value}
          className={option === value ? 'active' : ''}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export function Field({
  label,
  hint,
  wide,
  children,
}: {
  label: string;
  hint?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={wide ? 'field field-wide' : 'field'}>
      <span className="field-label">{label}</span>
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-art" aria-hidden="true">
        <Photo src={PHOTOS.stillLife} alt="" className="empty-photo" />
      </div>
      <p className="empty-title">{title}</p>
      {hint ? <p className="empty-hint">{hint}</p> : null}
      {action ? <div className="empty-action">{action}</div> : null}
    </div>
  );
}

const STATUS_CLASS: Record<BeanStatus, string> = {
  养豆中: 'resting',
  最佳赏味: 'peak',
  已喝完: 'done',
};

export function StatusDot({ status }: { status: BeanStatus }) {
  return <span className={`status-dot dot-${STATUS_CLASS[status]}`} aria-hidden="true" />;
}

export function StatusBadge({ status }: { status: BeanStatus }) {
  return (
    <span className={`status status-${STATUS_CLASS[status]}`}>
      <StatusDot status={status} />
      {status}
    </span>
  );
}

const TREND_LABEL: Record<Trend, string> = {
  up: '上升',
  down: '下降',
  flat: '持平',
};

export function TrendMark({ trend }: { trend: Trend }) {
  const arrow = trend === 'up' ? '▲' : trend === 'down' ? '▼' : '▬';
  return (
    <span className={`trend trend-${trend}`}>
      {arrow} {TREND_LABEL[trend]}
    </span>
  );
}

export function MiniBars({ values }: { values: Scores }) {
  return (
    <div className="mini-bars">
      {SCORE_DIMENSIONS.map((dimension) => {
        const filled = Math.round(Math.min(10, Math.max(0, values[dimension])));
        return (
          <div className="mini-bar" key={dimension} aria-label={`${dimension} ${values[dimension].toFixed(1)}`}>
            <span className="mini-bar-label">{dimension}</span>
            <span className="mini-bar-track" aria-hidden="true">
              {Array.from({ length: 10 }, (_, index) => (
                <span className={index < filled ? 'mini-block on' : 'mini-block'} key={index} />
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'error'; children: ReactNode }) {
  return <div className={`notice notice-${tone}`}>{children}</div>;
}

export function Sheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <section
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" aria-label="关闭" onClick={onClose}>
            ×
          </button>
        </header>
        <div className="sheet-body">{children}</div>
      </section>
    </div>
  );
}
