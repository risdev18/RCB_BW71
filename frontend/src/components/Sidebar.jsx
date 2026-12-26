import {
  Activity,
  Clock,
  ClipboardCheck,
  LayoutGrid,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { NAV_ITEMS } from '../config/env';
import aapadvyuhLogo from '../assets/aapadvyuh-logo.png';

const ICON_MAP = {
  overview: LayoutGrid,
  plan: ClipboardCheck,
  whatif: SlidersHorizontal,
  history: Clock,
};

export function Sidebar({
  activeNav,
  onSelectNav,
  mode,
  wsStatus,
  error,
  onOpenConnectionModal,
  onGoLanding,
}) {
  const connText =
    mode === 'mock'
      ? 'Example Mode (Simulated)'
      : error
        ? 'Server Offline'
        : wsStatus === 'connected'
          ? 'Live Connected'
          : 'Reconnecting...';

  return (
    <aside className="sidebar" aria-label="Main Navigation">
      <button
        type="button"
        className="brand"
        onClick={onGoLanding}
        style={{
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 6,
          background: 'none',
          border: 'none',
          borderBottom: '1px solid var(--border-dark)',
          cursor: 'pointer',
          textAlign: 'left',
          width: '100%',
        }}
        title="Back to Home"
      >
        <img
          src={aapadvyuhLogo}
          alt="AAPADVYUH"
          style={{ width: '100%', maxWidth: 184, height: 'auto', objectFit: 'contain', display: 'block' }}
        />
        <div className="brand-sub" style={{ paddingLeft: 2 }}>
          Raigad District (Simulated)
        </div>
      </button>

      <div className="nav-label">Pages</div>
      <nav className="nav-list">
        {NAV_ITEMS.map((item) => {
          const Icon = ICON_MAP[item.icon] || Activity;
          const isActive = activeNav === item.id;

          return (
            <button
              key={item.id}
              type="button"
              className={`nav-btn${isActive ? ' active' : ''}`}
              onClick={() => onSelectNav(item)}
              style={{ fontSize: 13, padding: '10px 12px' }}
            >
              <span className="nav-icon">
                <Icon size={16} strokeWidth={1.8} />
              </span>
              <span className="nav-text">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="side-bottom">
        <button
          type="button"
          className={`secure-card${mode === 'live' && !error && wsStatus === 'connected' ? ' live' : ''}`}
          onClick={onOpenConnectionModal}
          style={{ width: '100%', cursor: 'pointer', textAlign: 'left' }}
          title="Check or switch connection mode"
        >
          <ShieldCheck
            size={16}
            color={error ? '#DC2626' : mode === 'live' && wsStatus === 'connected' ? '#16A34A' : '#EA580C'}
          />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="secure-title">{connText}</div>
            <div className="secure-sub">Click to switch mode</div>
          </div>
        </button>
      </div>
    </aside>
  );
}
