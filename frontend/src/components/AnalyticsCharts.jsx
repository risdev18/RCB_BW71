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
          <span className="micro">RECHARTS · % OF TARGET</span>
        </div>
        <div className="panel-body" style={{ height: 248 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={sectorReadinessData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2c3a" vertical={false} />
              <XAxis dataKey="name" stroke="#758493" tick={{ fontSize: 10, fill: '#8c9ba9' }} />
              <YAxis domain={[0, 100]} stroke="#758493" tick={{ fontSize: 9, fill: '#8c9ba9' }} />
              <Tooltip
                contentStyle={{
                  background: '#0d1720',
                  border: '1px solid #2b4556',
                  borderRadius: 4,
                  fontSize: 10.5,
                  fontFamily: 'IBM Plex Mono, monospace',
                }}
              />
              <Legend wrapperStyle={{ fontSize: 10 }} />
              <Bar dataKey="Medical" fill="#75d9e9" radius={[2, 2, 0, 0]} />
              <Bar dataKey="Water" fill="#6f9fd4" radius={[2, 2, 0, 0]} />
              <Bar dataKey="Power" fill="#c1b485" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h3>Allocation fulfillment profile</h3>
          <span className="micro">
            {currentPlan ? `${currentPlan.id} · METRICS` : 'AWAITING PLAN'}
          </span>
        </div>
        <div className="panel-body" style={{ height: 248 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={fulfillmentData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2c3a" vertical={false} />
              <XAxis dataKey="name" stroke="#758493" tick={{ fontSize: 10, fill: '#8c9ba9' }} />
              <YAxis domain={[0, 100]} stroke="#758493" tick={{ fontSize: 9, fill: '#8c9ba9' }} />
              <Tooltip
                contentStyle={{
                  background: '#0d1720',
                  border: '1px solid #2b4556',
                  borderRadius: 4,
                  fontSize: 10.5,
                  fontFamily: 'IBM Plex Mono, monospace',
                }}
              />
              <Legend wrapperStyle={{ fontSize: 10 }} />
              <Bar dataKey="Fulfillment" fill="#7cde98" radius={[2, 2, 0, 0]} />
              <Bar dataKey="Target" fill="#233647" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
