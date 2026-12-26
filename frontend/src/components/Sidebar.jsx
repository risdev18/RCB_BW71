import {
  Activity,
  BookOpen,
  Clock,
  Cpu,
  LayoutGrid,
  Package,
  Radar,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  TrendingDown,
  Truck,
} from 'lucide-react';
import { NAV_ITEMS } from '../config/env';
import aapadvyuhLogo from '../assets/aapadvyuh-logo.png';

const ICON_MAP = {
  overview: LayoutGrid,
  forecast: TrendingDown,
  sectors: Radar,
  inventory: Package,
  fleet: Truck,
  threats: ShieldAlert,
  ai: Cpu,
  history: Clock,
  simulator: SlidersHorizontal,
};

export function Sidebar({
  activeNav,
  onSelectNav,
  criticalAlertCount,
  imminentForecastCount = 0,
  mode,
  wsStatus,
  onOpenConnectionModal,
  onOpenGuide,
}) {
  return (
    <aside className="sidebar" aria-label="Command Navigation">
      <div className="brand" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
        <img
          src={aapadvyuhLogo}
          alt="AAPADVYUH Logo"
          style={{ width: '100%', maxWidth: 186, height: 'auto', objectFit: 'contain', display: 'block' }}
        />
        <div className="brand-sub" style={{ paddingLeft: 2 }}>Emergency Intelligence &amp; Coordination</div>
      </div>

      <div className="nav-label">Command Workspace</div>
      <nav className="nav-list">
        {NAV_ITEMS.map((item) => {
          const Icon = ICON_MAP[item.icon] || Activity;
          const isActive = activeNav === item.id;
          const badge =
            item.badgeKey === 'criticalAlerts'
              ? criticalAlertCount
              : item.badgeKey === 'imminentForecasts'
                ? imminentForecastCount
                : 0;

          return (
            <button
              key={item.id}
              type="button"
              className={`nav-btn${isActive ? ' active' : ''}`}
              onClick={() => onSelectNav(item)}
              title={item.label}
            >
              <span className="nav-icon">
                <Icon size={15} strokeWidth={1.7} />
              </span>
              <span className="nav-text">{item.label}</span>
              {badge > 0 && <span className="nav-count">{badge}</span>}
            </button>
          );
        })}
      </nav>

      <div className="side-bottom">
        {onOpenGuide && (
          <button
            type="button"
            className="nav-btn"
            onClick={onOpenGuide}
            style={{ border: '1px solid #343D42', background: '#2A3236' }}
            title="Open Project Guide"
          >
            <span className="nav-icon">
              <BookOpen size={15} strokeWidth={1.7} />
            </span>
            <span className="nav-text">Project Guide</span>
          </button>
        )}
        <button
          type="button"
          className={`secure-card${mode === 'live' && wsStatus === 'connected' ? ' live' : ''}`}
          onClick={onOpenConnectionModal}
          style={{ width: '100%', cursor: 'pointer', textAlign: 'left' }}
          title="Configure API & WebSocket connection"
        >
          <ShieldCheck
            size={16}
            color={mode === 'live' && wsStatus === 'connected' ? '#7cde98' : '#75d9e9'}
          />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="secure-title">
              {mode === 'live' ? 'Command link · Live' : 'Command link · Demo'}
            </div>
            <div className="secure-sub">
              {mode === 'live'
                ? wsStatus === 'connected'
                  ? 'WS STREAM CONNECTED'
                  : `WS: ${wsStatus.toUpperCase()}`
                : 'SIMULATED CONNECTION'}
            </div>
          </div>
        </button>

        <div className="operator-row">
          <div className="avatar">JC</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="operator-name">J. Carter</div>
            <div className="operator-role">MISSION COMMANDER</div>
          </div>
          <span className="dot green" aria-hidden="true" />
        </div>

        <div className="version-str">
          AAPADVYUH v2.5.0 · {mode === 'live' ? 'FASTAPI LIVE' : 'DEMO ENVIRONMENT'}
        </div>
      </div>
    </aside>
  );
}
