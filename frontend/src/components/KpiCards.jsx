import { AlertTriangle, Droplets, HeartPulse, Zap } from 'lucide-react';

export function KpiCards({ sectors, depot, mode }) {
  const needHelpCount = sectors.filter((s) => s.status === 'critical' || s.status === 'elevated').length;
  const mostUrgent =
    sectors.find((s) => s.status === 'critical') ||
    sectors[0] ||
    null;

  const medAvail = depot ? depot.available.medical : 0;
  const waterAvail = depot ? depot.available.water : 0;
  const powerAvail = depot ? depot.available.power : 0;
  const isDemo = mode === 'mock';

  return (
    <section className="stats-grid" aria-label="Simple Disaster Summary">
      <div className="stat-card" style={{ borderTop: '3px solid #DC2626' }}>
        <div className="stat-top">
          <span className="stat-label">Villages needing help</span>
          <AlertTriangle size={16} color="#DC2626" />
        </div>
        <div className="stat-body">
          <div>
            <div className="stat-number critical">{needHelpCount} villages need help</div>
            <div className="stat-meta">
              {mostUrgent ? `Most urgent: ${mostUrgent.name}` : 'Checking villages...'}
              {isDemo ? ' · Example data' : ''}
            </div>
          </div>
        </div>
      </div>

      <div className="stat-card" style={{ borderTop: '3px solid #2563EB' }}>
        <div className="stat-top">
          <span className="stat-label">Medicine available</span>
          <HeartPulse size={16} color="#2563EB" />
        </div>
        <div className="stat-body">
          <div>
            <div className="stat-number">{medAvail.toLocaleString()} kits</div>
            <div className="stat-meta">
              For people who are sick{isDemo ? ' · Example' : ''}
            </div>
          </div>
        </div>
      </div>

      <div className="stat-card" style={{ borderTop: '3px solid #16A34A' }}>
        <div className="stat-top">
          <span className="stat-label">Clean water available</span>
          <Droplets size={16} color="#16A34A" />
        </div>
        <div className="stat-body">
          <div>
            <div className="stat-number">{waterAvail.toLocaleString()} litres</div>
            <div className="stat-meta">
              Safe drinking water{isDemo ? ' · Example' : ''}
            </div>
          </div>
        </div>
      </div>

      <div className="stat-card" style={{ borderTop: '3px solid #EA580C' }}>
        <div className="stat-top">
          <span className="stat-label">Electricity available</span>
          <Zap size={16} color="#EA580C" />
        </div>
        <div className="stat-body">
          <div>
            <div className="stat-number">{powerAvail.toLocaleString()} units</div>
            <div className="stat-meta">
              Emergency power{isDemo ? ' · Example' : ''}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
