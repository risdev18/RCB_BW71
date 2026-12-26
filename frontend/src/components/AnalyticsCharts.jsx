import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getFulfillmentPct } from '../utils/coordinates';

export function AnalyticsCharts({ sectors, currentPlan }) {
  const sectorReadinessData = sectors.map((s) => ({
    name: s.id,
    fullName: s.name,
    Medical: getFulfillmentPct(s.current_levels.medical, s.target_levels.medical),
    Water: getFulfillmentPct(s.current_levels.water, s.target_levels.water),
    Power: getFulfillmentPct(s.current_levels.power, s.target_levels.power),
  }));

  const fulfillmentData = currentPlan
    ? [
        { name: 'Medical', Fulfillment: currentPlan.metrics.medical_fulfillment_pct, Target: 100 },
        { name: 'Water', Fulfillment: currentPlan.metrics.water_fulfillment_pct, Target: 100 },
        { name: 'Power', Fulfillment: currentPlan.metrics.power_fulfillment_pct, Target: 100 },
        {
          name: 'Equity',
          Fulfillment: Math.round(currentPlan.metrics.equity_score * 100),
          Target: 100,
        },
      ]
    : [];

  return (
    <section className="charts-grid" aria-label="Operational Analytics">
      <div className="panel">
        <div className="panel-head">
          <h3>Sector resource readiness</h3>
          <span className="micro">LIVE RESERVES · % OF TARGET</span>
        </div>
        <div className="panel-body" style={{ minHeight: 248 }}>
          {sectorReadinessData.length === 0 ? (
            <div className="empty-state">No sector telemetry available.</div>
          ) : (
            <ResponsiveContainer width="100%" height={224} minWidth={0}>
              <BarChart data={sectorReadinessData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DB" vertical={false} />
                <XAxis dataKey="name" stroke="#727873" tick={{ fontSize: 10, fill: '#202629' }} />
                <YAxis domain={[0, 100]} stroke="#727873" tick={{ fontSize: 9, fill: '#727873' }} />
                <Tooltip
                  contentStyle={{
                    background: '#202629',
                    border: '1px solid #343D42',
                    borderRadius: 6,
                    color: '#F2F0E9',
                    fontSize: 10.5,
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="Medical" fill="#E66B35" radius={[2, 2, 0, 0]} />
                <Bar dataKey="Water" fill="#82977D" radius={[2, 2, 0, 0]} />
                <Bar dataKey="Power" fill="#D7A344" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h3>Allocation fulfillment profile</h3>
          <span className="micro">
            {currentPlan ? `${currentPlan.id} · METRICS` : 'AWAITING PLAN'}
          </span>
        </div>
        <div className="panel-body" style={{ minHeight: 248 }}>
          {fulfillmentData.length === 0 ? (
            <div className="empty-state">
              Generate an allocation plan to inspect Medical, Water, Power, and Equity fulfillment.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={224} minWidth={0}>
              <BarChart data={fulfillmentData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DB" vertical={false} />
                <XAxis dataKey="name" stroke="#727873" tick={{ fontSize: 10, fill: '#202629' }} />
                <YAxis domain={[0, 100]} stroke="#727873" tick={{ fontSize: 9, fill: '#727873' }} />
                <Tooltip
                  contentStyle={{
                    background: '#202629',
                    border: '1px solid #343D42',
                    borderRadius: 6,
                    color: '#F2F0E9',
                    fontSize: 10.5,
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="Fulfillment" fill="#82977D" radius={[2, 2, 0, 0]} />
                <Bar dataKey="Target" fill="#DDDCD4" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </section>
  );
}
