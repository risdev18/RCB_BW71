import { useState } from 'react';
import { Bell, AlertTriangle, Menu, Radio, SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react';
import { formatRelativeTime, formatUtcTime } from '../utils/coordinates';
import { soundEngine } from '../utils/soundEngine';

export function HeaderBar({ utcNow, alerts, mode, wsStatus, error, onOpenConnectionModal, onToggleMobileMenu }) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [soundOpen, setSoundOpen] = useState(false);
  const [muted, setMuted] = useState(soundEngine.muted); // OFF by default
  const [volume, setVolume] = useState(soundEngine.volume);
  const [sfxEnabled, setSfxEnabled] = useState(soundEngine.sfxEnabled);
  const [ambienceEnabled, setAmbienceEnabled] = useState(soundEngine.ambienceEnabled);
  const criticalCount = alerts.filter((a) => a.severity === 'critical').length;

  const statusInfo =
    mode === 'mock'
      ? { label: 'Example Mode', dot: 'amber' }
      : error
        ? { label: 'Server Offline', dot: 'red' }
        : wsStatus === 'connected'
          ? { label: 'Live Connected', dot: 'green' }
          : { label: 'Reconnecting...', dot: 'amber' };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleVolume = (e) => {
    const v = Number(e.target.value);
    setVolume(v);
    soundEngine.setVolume(v);
    if (v > 0 && muted) {
      setMuted(false);
      soundEngine.setMuted(false);
    }
  };

  const toggleSfx = () => {
    const next = !sfxEnabled;
    setSfxEnabled(next);
    soundEngine.setSfxEnabled(next);
  };

  const toggleAmbience = () => {
    const next = !ambienceEnabled;
    setAmbienceEnabled(next);
    soundEngine.setAmbienceEnabled(next);
  };

  return (
    <header className="topbar">
      <div className="topbar-left" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {onToggleMobileMenu && (
          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            onClick={onToggleMobileMenu}
            aria-label="Toggle menu"
          >
            <Menu size={16} />
          </button>
        )}
        <div>
          <h1>CRISISCORE — Rescue Mission Control</h1>
          <div className="sub">Raigad District (Simulated) · Human-approved AI rescue plans</div>
        </div>
      </div>

      <div className="topbar-right">
        {/* Sound Controls (OFF by default, separate SFX & Ambience) */}
        <div style={{ position: 'relative' }}>
          <div className="status-chip" style={{ gap: 6 }}>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Turn sound ON' : 'Turn sound OFF'}
              title={muted ? 'Sound OFF — Click to enable' : 'Sound ON — Click to mute'}
              style={{ background: 'none', border: 'none', color: '#112D1E', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, padding: 0, fontSize: 11, fontWeight: 700 }}
            >
              {muted ? <VolumeX size={14} color="#64748B" /> : <Volume2 size={14} color="#16A34A" />}
              <span>{muted ? 'OFF' : 'ON'}</span>
            </button>
            <input
              type="range"
              aria-label="Sound volume"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={handleVolume}
              style={{ width: 50, accentColor: '#16A34A', cursor: 'pointer' }}
            />
            <button
              type="button"
              onClick={() => setSoundOpen((s) => !s)}
              aria-label="Audio channel settings"
              title="Interface sounds & background ambience"
              style={{ background: 'none', border: 'none', color: '#4B5D52', cursor: 'pointer', display: 'grid', placeItems: 'center', padding: 0 }}
            >
              <SlidersHorizontal size={12} />
            </button>
          </div>

          {soundOpen && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 38,
                width: 240,
                background: '#FFFFFF',
                border: '1.5px solid #DCD9CC',
                borderRadius: 10,
                boxShadow: '0 12px 28px rgba(17,45,30,0.16)',
                padding: 12,
                zIndex: 110,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                fontSize: 12,
                color: '#112D1E',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700 }}>
                <span>Audio Channels</span>
                <button type="button" onClick={() => setSoundOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4B5D52' }}>
                  <X size={13} />
                </button>
              </div>
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
                <span>Interface Sounds</span>
                <input type="checkbox" checked={sfxEnabled} onChange={toggleSfx} style={{ accentColor: '#16A34A' }} />
              </label>
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
                <span>Background Ambience</span>
                <input type="checkbox" checked={ambienceEnabled} onChange={toggleAmbience} style={{ accentColor: '#16A34A' }} />
              </label>
            </div>
          )}
        </div>

        <button
          type="button"
          className="status-chip"
          onClick={onOpenConnectionModal}
          style={{ cursor: 'pointer' }}
          title="Connection status"
        >
          <span className={`dot ${statusInfo.dot}`} />
          <strong style={{ color: '#112D1E', fontWeight: 600 }}>{statusInfo.label}</strong>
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
            style={{ background: '#152036', borderColor: '#24334D', color: '#F8FAFC' }}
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
                border: '1.5px solid #DCD9CC',
                borderRadius: 10,
                boxShadow: '0 16px 36px rgba(17, 45, 30, 0.18)',
                zIndex: 100,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '10px 12px',
                  borderBottom: '1px solid #DCD9CC',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: '#073F2B',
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
                  <div style={{ padding: 12, color: '#94A3B8', textAlign: 'center', fontSize: 12 }}>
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
