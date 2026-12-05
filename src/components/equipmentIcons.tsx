import type { EquipmentCategory } from '../domain/types';

export function EquipIcon({ category }: { category: EquipmentCategory }) {
  return (
    <svg
      className="equip-icon-svg"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {category === '磨豆机' ? (
        <>
          <rect x="8" y="9.4" width="8" height="9" rx="2.4" />
          <path d="M8.6 9.4V8h6.8v1.4" />
          <path d="M12 8V6.4" />
          <path d="M12 6.4h4.4" />
          <circle cx="16.9" cy="6.4" r="1.1" />
          <path d="M9.7 12.6h4.6" />
        </>
      ) : null}

      {category === '壶' ? (
        <>
          <path d="M7 10.6h7.2l.8 6a2.1 2.1 0 0 1-2.1 2.4H8.3a2.1 2.1 0 0 1-2.1-2.4z" />
          <path d="M14 12c2.3-.5 3.6.5 4.1 2.5" />
          <path d="M7.3 11.2c-1.5-.6-2.1-1.5-2.3-2.9" />
          <path d="M9.9 10.6V9.2h1.4v1.4" />
        </>
      ) : null}

      {category === '秤' ? (
        <>
          <rect x="4.6" y="7.6" width="14.8" height="9.6" rx="3" />
          <rect x="7.4" y="10" width="3.4" height="2.2" rx="0.7" />
          <path d="M14.3 11.2a2 2 0 1 0 2 2" />
          <path d="M7.6 17.2v1.6M16.4 17.2v1.6" />
        </>
      ) : null}

      {category === '滤杯' ? (
        <>
          <path d="M6.2 6.4h11.6l-3.3 8.2a2 2 0 0 1-1.9 1.3h-1.2a2 2 0 0 1-1.9-1.3z" />
          <path d="M8.5 10.2h7" />
          <path d="M9.9 15.9v2.5h4.2v-2.5" />
        </>
      ) : null}

      {category === '滤纸' ? (
        <>
          <path d="M7.2 5.8h9.6l-2.3 7.4a2 2 0 0 1-1.9 1.4h-1.2a2 2 0 0 1-1.9-1.4z" />
          <path d="M8.8 9.6h6.4" />
          <path d="M6.8 17.2h10.4" />
          <path d="M7.8 19.4h8.4" />
        </>
      ) : null}
    </svg>
  );
}
