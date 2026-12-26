import { useState } from 'react';
import { Bell, AlertTriangle, Radio, X } from 'lucide-react';
import { formatRelativeTime, formatUtcTime } from '../utils/coordinates';

export function HeaderBar({ utcNow, alerts, mode, wsStatus, onOpenConnectionModal }) {
  const [notifOpen, setNotifOpen] = useState(false);
  const criticalCount = alerts.filter((a) => a.severity === 'critical').length;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <h1>ResilientEdge AI Command Center</h1>
        <div className="sub">Disaster response &amp; resource intelligence</div>
      </div>

      <div className="topbar-right">
        <span className="status-chip">
          <span className="dot green" />
          System status: <strong style={{ color: '#dce4ec', fontWeight: 500 }}>Operational</strong>
        </span>

        <button
          type="button"
          className="status-chip"
          onClick={onOpenConnectionModal}
          style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
          title="Click to configure Live Backend / Demo Mode"
        >
          <span
            className={`dot ${
              mode === 'live' ? (wsStatus === 'connected' ? 'green' : 'amber') : 'cyan'
            }`}
          />
          {mode === 'live'
            ? wsStatus === 'connected'
              ? 'Live WS stream'
              : 'Live API mode'
            : 'Live monitoring (Demo)'}
        </button>

        <div className="clock-pill" aria-label="UTC Clock">
          {formatUtcTime(utcNow)}
        </div>

        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className="icon-btn"
            aria-label="View notifications"
            onClick={() => setNotifOpen((o) => !o)}
          >
            <Bell size={15} />
            {criticalCount > 0 && <span className="notif-dot" />}
          </button>

          {notifOpen && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 40,
                width: 340,
                maxWidth: '90vw',
                background: '#0f1a24',
                border: '1px solid #2b4456',
                borderRadius: 5,
                boxShadow: '0 16px 40px rgba(0,0,0,0.55)',
                zIndex: 100,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '10px 12px',
                  borderBottom: '1px solid #233342',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: '#13222e',
                }}
              >
                <span className="micro" style={{ color: '#a1e7e9' }}>
                  Active Alerts ({alerts.length})
                </span>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  style={{ background: 'none', border: 'none', color: '#8c9ba9', cursor: 'pointer' }}
                >
                  <X size={13} />
                </button>
              </div>
              <div style={{ maxHeight: 300, overflowY: 'auto', padding: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {alerts.length === 0 ? (
                  <div style={{ padding: 12, color: '#758493', textAlign: 'center', fontSize: 11 }}>
                    No active alerts.
                  </div>
                ) : (
                  alerts.slice(0, 8).map((a) => (
                    <div
                      key={a.id}
                      className={`alert-item ${a.severity === 'warning' ? 'warning' : ''}`}
                      style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}
                    >
                      <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', gap: 8 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                          {a.severity === 'critical' ? <AlertTriangle size={12} /> : <Radio size={12} />}
                          {a.title}
                        </span>
                        <span className="micro" style={{ fontSize: 8 }}>
                          {formatRelativeTime(a.timestamp)}
                        </span>
                      </div>
                      <span style={{ fontSize: 10.5, opacity: 0.9 }}>{a.message}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
