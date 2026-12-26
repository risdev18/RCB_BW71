import { useEffect, useState } from 'react';
import { AlertTriangle, Droplets, HeartPulse, Zap } from 'lucide-react';

function CountUpNumber({ value, suffix = '' }) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(value);
      return;
    }
    const startVal = 0;
    const duration = 1200;
    const startTime = performance.now();
    let rafId = null;

    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + (value - startVal) * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [value]);

  return (
    <>
      {display.toLocaleString()}
      {suffix}
    </>
  );
}

export function KpiCards({ sectors, depot, mode }) {
  const needHelpCount = sectors.filter((s) => s.status === 'critical' || s.status === 'elevated').length;
  const mostUrgent = sectors.find((s) => s.status === 'critical') || sectors[0] || null;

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
            <div className="stat-number critical">
              <CountUpNumber value={needHelpCount} suffix=" villages need help" />
            </div>
            <div className="stat-meta">
              {mostUrgent ? `Most urgent: ${mostUrgent.name}` : 'Checking villages...'}
              {isDemo ? ' · Example data' : ''}
            </div>
          </div>
        </div>
      </div>

      <div className="stat-card" style={{ borderTop: '3px solid #16A34A' }}>
        <div className="stat-top">
          <span className="stat-label">Medicine available</span>
          <HeartPulse size={16} color="#16A34A" />
        </div>
        <div className="stat-body">
          <div>
            <div className="stat-number">
              <CountUpNumber value={medAvail} suffix=" kits" />
            </div>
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
            <div className="stat-number">
              <CountUpNumber value={waterAvail} suffix=" litres" />
            </div>
            <div className="stat-meta">
              Safe drinking water{isDemo ? ' · Example' : ''}
            </div>
          </div>
        </div>
      </div>

      <div className="stat-card" style={{ borderTop: '3px solid #D97706' }}>
        <div className="stat-top">
          <span className="stat-label">Electricity available</span>
          <Zap size={16} color="#D97706" />
        </div>
        <div className="stat-body">
          <div>
            <div className="stat-number">
              <CountUpNumber value={powerAvail} suffix=" units" />
            </div>
            <div className="stat-meta">
              Emergency power{isDemo ? ' · Example' : ''}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
