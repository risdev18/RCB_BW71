import { useState } from 'react';
import { Bell, AlertTriangle, BookOpen, Home, Radio, X } from 'lucide-react';
import { formatRelativeTime, formatUtcTime } from '../utils/coordinates';

export function HeaderBar({ utcNow, alerts, mode, wsStatus, error, onOpenConnectionModal, onGoLanding, onOpenGuide }) {
  const [notifOpen, setNotifOpen] = useState(false);
  const criticalCount = alerts.filter((a) => a.severity === 'critical').length;

  const systemHealth =
    mode === 'mock'
      ? { label: 'Demo Simulation', dot: 'orange' }
      : error
        ? { label: 'Disconnected', dot: 'red' }
        : wsStatus === 'connected'
          ? { label: 'Operational', dot: 'green' }
          : { label: 'Degraded (REST Only)', dot: 'amber' };

  const streamLabel =
    mode === 'mock'
      ? 'Simulated Engine'
      : error
        ? 'Backend Offline'
        : wsStatus === 'connected'
          ? 'Live WS Stream'
          : `WS ${wsStatus}`;

  const streamDot =
    mode === 'mock'
      ? 'orange'
      : error
        ? 'red'
        : wsStatus === 'connected'
          ? 'green'
          : 'amber';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <h1>ResilientEdge AI Command Center</h1>
        <div className="sub">Simulation-first crisis intelligence &amp; human-approved response</div>
      </div>

      <div className="topbar-right">
        {onOpenGuide && (
          <button
            type="button"
            className="btn-outline"
            style={{ padding: '5px 10px', fontSize: 11 }}
            onClick={onOpenGuide}
            title="Open Project Guide (Problem, Architecture, Stack)"
          >
            <BookOpen size={12} /> Project Guide
          </button>
        )}
        {onGoLanding && (
          <button
            type="button"
            className="btn-outline"
            style={{ padding: '5px 10px', fontSize: 11 }}
            onClick={onGoLanding}
            title="Return to Product Overview"
          >
            <Home size={12} /> Overview Page
          </button>
        )}

        <span className="status-chip" title="Reflects actual backend and WebSocket connectivity">
          <span className={`dot ${systemHealth.dot}`} />
          System: <strong style={{ color: '#202629', fontWeight: 600 }}>{systemHealth.label}</strong>
        </span>

        <button
          type="button"
          className="status-chip"
          onClick={onOpenConnectionModal}
          style={{ cursor: 'pointer' }}
          title="Configure Live Backend / Demo Mode"
        >
          <span className={`dot ${streamDot}`} />
          {streamLabel}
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
                background: '#FFFFFF',
                border: '1px solid #C6C4BA',
                borderRadius: 8,
                boxShadow: '0 16px 36px rgba(32,38,41,0.16)',
                zIndex: 100,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '10px 12px',
                  borderBottom: '1px solid #DDDCD4',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: '#202629',
                  color: '#FFFFFF',
                }}
              >
                <span className="micro" style={{ color: '#F2F0E9' }}>
                  Active Alerts ({alerts.length})
                </span>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  style={{ background: 'none', border: 'none', color: '#F2F0E9', cursor: 'pointer' }}
                >
                  <X size={13} />
                </button>
              </div>
              <div style={{ maxHeight: 300, overflowY: 'auto', padding: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {alerts.length === 0 ? (
                  <div style={{ padding: 12, color: '#727873', textAlign: 'center', fontSize: 11.5 }}>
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
                      <span style={{ fontSize: 10.5 }}>{a.message}</span>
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
