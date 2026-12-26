function Sparkline({ color = '#75d9e9', points }) {
  return (
    <svg className="stat-spark" viewBox="0 0 70 25" fill="none" aria-hidden="true">
      <polyline
        points={points}
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function KpiCards({ sectors, depot, currentPlan }) {
  const totalPopulation = sectors.reduce((sum, s) => sum + (s.population || 0), 0);
  const criticalCount = sectors.filter((s) => s.status === 'critical').length;

  const availTotal = depot
    ? depot.available.medical + depot.available.water + depot.available.power
    : 0;
  const initTotal = depot
    ? Math.max(1, depot.initial.medical + depot.initial.water + depot.initial.power)
    : 1;
  const capacityPct = Math.round((availTotal / initTotal) * 100);

  const fulfillmentPct = currentPlan ? currentPlan.metrics.overall_fulfillment_pct : 0;
  const equityScore = currentPlan ? Math.round(currentPlan.metrics.equity_score * 100) : 0;

  return (
    <section className="stats-grid" aria-label="Operational Metrics">
      <div className="stat-card">
        <div className="stat-top">
          <span className="stat-label">Population at risk</span>
          <span className="dot cyan" style={{ width: 6, height: 6 }} />
        </div>
        <div className="stat-body">
          <div>
            <div className="stat-number">{totalPopulation.toLocaleString()}</div>
            <div className="stat-meta">Across {sectors.length} isolated sectors</div>
          </div>
          <Sparkline color="#75d9e9" points="2,20 12,18 22,19 32,14 42,16 54,10 68,12" />
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-top">
          <span className="stat-label">Resources available</span>
          <span className="dot cyan" style={{ width: 6, height: 6 }} />
        </div>
        <div className="stat-body">
          <div>
            <div className="stat-number">{availTotal.toLocaleString()}</div>
            <div className="stat-meta">{capacityPct}% of central depot capacity</div>
          </div>
          <Sparkline color="#75d9e9" points="2,8 14,10 24,9 36,14 48,13 58,17 68,16" />
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-top">
          <span className="stat-label">Plan fulfillment</span>
          <span className="dot green" style={{ width: 6, height: 6 }} />
        </div>
        <div className="stat-body">
          <div>
            <div className="stat-number">{fulfillmentPct.toFixed(1)}%</div>
            <div className="stat-meta positive">Equity index {equityScore}% across zones</div>
          </div>
          <Sparkline color="#7cde98" points="2,21 12,18 24,15 36,13 46,10 58,7 68,5" />
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-top">
          <span className="stat-label">Critical sectors</span>
          <span className="dot red" style={{ width: 6, height: 6 }} />
        </div>
        <div className="stat-body">
          <div>
            <div className="stat-number critical">
              {String(criticalCount).padStart(2, '0')}
            </div>
            <div className="stat-meta">
              {criticalCount > 0 ? 'Immediate assistance required' : 'All sectors stabilized'}
            </div>
          </div>
          <div className="mono" style={{ fontSize: 9, color: '#f47573', textAlign: 'right' }}>
            PRIORITY
            <br />
            LEVEL 01
          </div>
        </div>
      </div>
    </section>
  );
}
