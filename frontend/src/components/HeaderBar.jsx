import { useState } from 'react';
import { Bell, AlertTriangle, Radio, X } from 'lucide-react';
import { formatRelativeTime, formatUtcTime } from '../utils/coordinates';

export function HeaderBar({ utcNow, alerts, mode, wsStatus, error, onOpenConnectionModal }) {
  const [notifOpen, setNotifOpen] = useState(false);
  const criticalCount = alerts.filter((a) => a.severity === 'critical').length;

  const statusInfo =
    mode === 'mock'
      ? { label: 'Example Mode', dot: 'amber' }
      : error
        ? { label: 'Server Offline', dot: 'red' }
        : wsStatus === 'connected'
          ? { label: 'Live Connected', dot: 'green' }
          : { label: 'Reconnecting...', dot: 'amber' };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <h1>AAPADVYUH — Disaster Help Planner</h1>
        <div className="sub">Raigad District (Simulated) · Human-approved AI plans</div>
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className="status-chip"
          onClick={onOpenConnectionModal}
          style={{ cursor: 'pointer' }}
          title="Connection status"
        >
          <span className={`dot ${statusInfo.dot}`} />
          <strong style={{ color: '#0F172A', fontWeight: 600 }}>{statusInfo.label}</strong>
        </button>

        <div className="clock-pill" aria-label="IST Clock">
          {formatUtcTime(utcNow)}
        </div>

        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className="icon-btn"
            aria-label="View alerts"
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
                background: '#FFFFFF',
                border: '1px solid #CBD5E1',
                borderRadius: 8,
                boxShadow: '0 16px 36px rgba(15,23,42,0.16)',
                zIndex: 100,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '10px 12px',
                  borderBottom: '1px solid #E2E8F0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: '#0F172A',
                  color: '#FFFFFF',
                }}
              >
                <span className="micro" style={{ color: '#F8FAFC' }}>
                  Alerts ({alerts.length})
                </span>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  style={{ background: 'none', border: 'none', color: '#F8FAFC', cursor: 'pointer' }}
                >
                  <X size={13} />
                </button>
              </div>
              <div style={{ maxHeight: 300, overflowY: 'auto', padding: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {alerts.length === 0 ? (
                  <div style={{ padding: 12, color: '#64748B', textAlign: 'center', fontSize: 12 }}>
                    No alerts right now.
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
                        <span className="micro" style={{ fontSize: 8.5 }}>
                          {formatRelativeTime(a.timestamp)}
                        </span>
                      </div>
                      <span style={{ fontSize: 11 }}>{a.message}</span>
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
