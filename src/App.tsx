import { useEffect, type CSSProperties } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useTabbarBend, TabbarBendDefs } from './components/TabbarBend';
import { useLiquidPanels } from './components/LiquidPanels';
import { TABBAR_PATH } from './navShape';
import { useStore } from './data/store';
import { PageWaves } from './components/PageWaves';
import { watchForUpdates } from './lib/updateCheck';
import type { TabIconName } from './tabIcons';
import BeansPage from './pages/BeansPage';
import BeanFormPage from './pages/BeanFormPage';
import BeanDetailPage from './pages/BeanDetailPage';
import BrewFormPage from './pages/BrewFormPage';
import BrewDetailPage from './pages/BrewDetailPage';
import RecordsPage from './pages/RecordsPage';
import ScorePage from './pages/ScorePage';
import EquipmentPage from './pages/EquipmentPage';
import EquipmentFormPage from './pages/EquipmentFormPage';

const TABS: Array<{ to: string; label: string; icon: TabIconName }> = [
  { to: '/beans', label: '豆仓', icon: 'bag' },
  { to: '/records', label: '记录', icon: 'book' },
  { to: '/score', label: '评分', icon: 'star' },
  { to: '/equipment', label: '器具', icon: 'grinder' },
];

const TAB_LIFT = [3, -9, -9, 3];

function TabIcon({ name }: { name: TabIconName }) {
  return (
    <span className="tab-icon-puck">
      <svg
        className="tab-icon"
        viewBox="0 0 24 24"
        width="21"
        height="21"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {name === 'bag' ? (
          <>
            <ellipse cx="12" cy="12" rx="5.5" ry="8.4" transform="rotate(-31 12 12)" />
            <path d="M9.9 6.6c3.4 1.9.7 5.5 3.6 7.4 1.4.9 1.7 2.2 1 3.6" />
          </>
        ) : null}
        {name === 'book' ? (
          <>
            <path d="M12 7.2c-1.6-1.3-3.7-1.9-6-1.9v12.4c2.3 0 4.4.6 6 1.9 1.6-1.3 3.7-1.9 6-1.9V5.3c-2.3 0-4.4.6-6 1.9Z" />
            <path d="M12 7.2v12.4" />
            <path d="M8.3 9.9h2M13.7 9.9h2" />
          </>
        ) : null}
        {name === 'star' ? (
          <>
            <path d="M11.4 4.8c.45 4.3 1.95 5.8 6.25 6.25-4.3.45-5.8 1.95-6.25 6.25-.45-4.3-1.95-5.8-6.25-6.25 4.3-.45 5.8-1.95 6.25-6.25Z" />
            <path d="M18 2.4c.18 1.7.78 2.3 2.48 2.48-1.7.18-2.3.78-2.48 2.48-.18-1.7-.78-2.3-2.48-2.48 1.7-.18 2.3-.78 2.48-2.48Z" />
          </>
        ) : null}
        {name === 'grinder' ? (
          <>
            <path d="M8 10.4h8l.8 6.2a1.7 1.7 0 0 1-1.7 1.9H8.9a1.7 1.7 0 0 1-1.7-1.9z" />
            <path d="M9.6 10.4V9.3h4.8v1.1" />
            <path d="M12 9.3V8.2" />
            <path d="M7.9 11.2c-1.6-.3-2.6-1.2-3-2.7" />
            <path d="M16 11.8c1.9.1 2.6 1.3 2.6 2.8" />
          </>
        ) : null}
      </svg>
    </span>
  );
}

export default function App() {
  const { loadError, saveError } = useStore();
  const { pathname } = useLocation();
  const bend = useTabbarBend();
  useLiquidPanels(pathname);

  useEffect(() => watchForUpdates(), []);

  const theme = pathname.startsWith('/records')
    ? 'records'
    : pathname.startsWith('/score')
      ? 'score'
      : pathname.startsWith('/equipment')
        ? 'equipment'
        : 'beans';

  return (
    <div className={`app-shell theme-${theme}`}>
      <PageWaves />

      {loadError ? <div className="global-notice">{loadError}</div> : null}
      {saveError ? <div className="global-notice">{saveError}</div> : null}

      <main className="app-main">
        <Routes>
          <Route path="/" element={<Navigate to="/beans" replace />} />
          <Route path="/beans" element={<BeansPage />} />
          <Route path="/beans/new" element={<BeanFormPage key="new" />} />
          <Route path="/beans/:id" element={<BeanDetailPage />} />
          <Route path="/beans/:id/edit" element={<BeanFormPage key="edit" />} />
          <Route path="/records" element={<RecordsPage />} />
          <Route path="/records/new" element={<BrewFormPage key="new" />} />
          <Route path="/records/:id" element={<BrewDetailPage />} />
          <Route path="/records/:id/edit" element={<BrewFormPage key="edit" />} />
          <Route path="/records/:id/clone" element={<BrewFormPage key="clone" />} />
          <Route path="/score" element={<ScorePage />} />
          <Route path="/equipment" element={<EquipmentPage />} />
          <Route path="/equipment/new" element={<EquipmentFormPage key="new" />} />
          <Route path="/equipment/:id/edit" element={<EquipmentFormPage key="edit" />} />
          <Route path="*" element={<Navigate to="/beans" replace />} />
        </Routes>
      </main>

      <nav className={bend ? 'tabbar has-bend' : 'tabbar'} aria-label="主导航">
        {bend ? <TabbarBendDefs bend={bend} /> : null}
        <svg className="tabbar-shape" viewBox="0 0 400 110" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <clipPath id="tabbar-clip" clipPathUnits="objectBoundingBox">
              <path d="M0.11 0.918A0.0975 0.3545 0 0 1 0.11 0.209Q0.5 -0.1 0.89 0.209A0.0975 0.3545 0 0 1 0.89 0.918Q0.5 0.609 0.11 0.918Z" />
            </clipPath>
            <clipPath id="tabbar-inside" clipPathUnits="userSpaceOnUse">
              <path d={TABBAR_PATH} />
            </clipPath>
            <linearGradient id="tabbar-rim" gradientUnits="userSpaceOnUse" x1="30" y1="0" x2="370" y2="118">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
              <stop offset="0.34" stopColor="#ffffff" stopOpacity="0.22" />
              <stop offset="0.56" stopColor="#ffffff" stopOpacity="0.1" />
              <stop offset="0.78" stopColor="#ffffff" stopOpacity="0.3" />
              <stop offset="1" stopColor="#ffffff" stopOpacity="0.62" />
            </linearGradient>
            <filter id="tabbar-glow" x="-20%" y="-60%" width="140%" height="220%">
              <feGaussianBlur stdDeviation="2.2" />
            </filter>
          </defs>
          <g clipPath="url(#tabbar-inside)">
            <path
              d={TABBAR_PATH}
              fill="none"
              stroke="url(#tabbar-rim)"
              strokeWidth="6"
              filter="url(#tabbar-glow)"
              opacity="0.55"
            />
          </g>
          <path className="tabbar-rim" d={TABBAR_PATH} />
          <path className="tabbar-outline" d={TABBAR_PATH} />
        </svg>
        <span className="tabbar-glass" aria-hidden="true" />
        {TABS.map((tab, index) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) => (isActive ? 'tab active' : 'tab')}
            style={{ '--tab-lift': `${TAB_LIFT[index]}px` } as CSSProperties}
          >
            {() => (
              <>
                <TabIcon name={tab.icon} />
                <span className="tab-label">{tab.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
