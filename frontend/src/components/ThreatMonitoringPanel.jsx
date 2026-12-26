import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { formatRelativeTime } from '../utils/coordinates';

export function ThreatMonitoringPanel({
  threats,
  routes,
  alerts,
  showThreatOverlay,
  onToggleThreatOverlay,
  exclusionRadiusKm,
  onChangeExclusionRadius,
  onUpdateThreat,
  isBusy,
}) {
  const safeCorridors = routes.filter((r) => !r.blocked).length;
  const restrictedZones = threats.filter((t) => t.active).length;
  const latestAlert = alerts[0] || null;

  const handleToggleThreat = (t) => {
    onUpdateThreat({
      threat_id: t.id,
      name: t.name,
      threat_type: t.threat_type,
      center: t.center,
      radius_km: t.radius_km,
      severity: t.severity,
      active: !t.active,
    });
  };

  const handleEscalateThreat = (t) => {
    onUpdateThreat({
      threat_id: t.id,
      name: t.name,
      threat_type: t.threat_type,
      center: t.id === 'T01' ? { x: 7.0, y: 1.5 } : t.center,
      radius_km: Number(Math.min(5.5, t.radius_km + 1.0).toFixed(1)),
      severity: Number(Math.min(0.98, t.severity + 0.25).toFixed(2)),
      active: true,
    });
  };

  return (
    <section className="panel" id="section-threats" aria-label="Threat Monitoring">
      <div className="panel-head">
        <h3>
          <ShieldAlert size={13} color="#f47573" />
          Threat monitoring
        </h3>
        <span className="micro" style={{ color: '#e5b65e' }}>
          ELEVATED · LEVEL 3
        </span>
      </div>
      <div className="panel-body">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 12,
          }}
        >
          <span style={{ fontSize: 11.5, color: '#dce4ec' }}>Threat perimeter overlay</span>
          <button
            type="button"
            role="switch"
            aria-checked={showThreatOverlay}
            aria-pressed={showThreatOverlay}
            className={`switch${showThreatOverlay ? ' on' : ''}`}
            onClick={onToggleThreatOverlay}
          >
            <span />
          </button>
        </div>

        <div className="slider-row">
          <div className="slider-head">
            <span style={{ color: '#8c9ba9' }}>Exclusion radius</span>
            <span className="mono" style={{ color: '#75d9e9' }}>
              {exclusionRadiusKm.toFixed(1)} km
            </span>
          </div>
          <input
            type="range"
            className="tac-slider"
            min={20}
            max={100}
            value={Math.round(exclusionRadiusKm * 10)}
            onChange={(e) => onChangeExclusionRadius(Number(e.target.value) / 10)}
          />
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            flexWrap: 'wrap',
            fontFamily: 'var(--font-mono)',
            fontSize: 9,
            marginBottom: 12,
          }}
        >
          <span style={{ color: '#7cde98' }}>● {safeCorridors} safe corridors</span>
          <span style={{ color: '#f47573' }}>● {restrictedZones} restricted zones</span>
          <span style={{ color: '#758493' }}>Wind NE / 12 km/h</span>
        </div>

        {/* Active Threats Quick Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>
          {threats.map((t) => (
            <div
              key={t.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '6px 8px',
                background: 'rgba(13,22,31,0.75)',
                border: `1px solid ${t.active ? '#49303a' : '#243442'}`,
                borderRadius: 3,
                fontSize: 10.5,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <span className="mono" style={{ color: t.active ? '#f47573' : '#758493', marginRight: 6 }}>
                  {t.id}
                </span>
                <span style={{ color: '#dce4ec' }}>{t.name}</span>
                <div className="micro" style={{ fontSize: 7.5 }}>
                  {t.threat_type.replace('_', ' ')} · {t.radius_km}km · SEV {Math.round(t.severity * 100)}%
                  {t.affected_route_ids?.length ? ` · BLOCKS ${t.affected_route_ids.join(', ')}` : ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '3px 6px', fontSize: 9 }}
                  disabled={isBusy}
                  onClick={() => handleEscalateThreat(t)}
                  title="Simulate threat escalation and trigger AI reallocation"
                >
                  Escalate
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '3px 6px', fontSize: 9 }}
                  disabled={isBusy}
                  onClick={() => handleToggleThreat(t)}
                >
                  {t.active ? 'Clear' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>

        {latestAlert && (
          <div className={`alert-item ${latestAlert.severity === 'warning' ? 'warning' : ''}`}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
              <AlertTriangle size={12} style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {latestAlert.title}
              </span>
            </span>
            <span className="mono" style={{ fontSize: 8.5, flexShrink: 0 }}>
              {formatRelativeTime(latestAlert.timestamp)}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
