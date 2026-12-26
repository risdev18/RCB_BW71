import {
  Activity,
  Clock,
  ClipboardCheck,
  LayoutGrid,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { NAV_ITEMS } from '../config/env';
import { CrisisCoreLogo } from './CrisisCoreLogo';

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
        <CrisisCoreLogo darkBg={true} size={32} />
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
    </aside>
  );
}
