import { useEffect, useState } from 'react';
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
import { FlaskConical, Play } from 'lucide-react';

export function ScenarioSimulatorPanel({ threats, onRunSimulation }) {
  const [medDelta, setMedDelta] = useState(20);
  const [waterDelta, setWaterDelta] = useState(300);
  const [threatRadius, setThreatRadius] = useState(3.5);
  const [medWeight, setMedWeight] = useState(35);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);

  const executeSim = async (overrides = {}) => {
    setRunning(true);
    const t01 = threats.find((t) => t.id === 'T01') || {
      id: 'T01',
      center: { x: 11.0, y: -1.5 },
      severity: 0.55,
    };
    const r = overrides.threatRadius ?? threatRadius;
    const md = overrides.medDelta ?? medDelta;
    const wd = overrides.waterDelta ?? waterDelta;
    const mw = (overrides.medWeight ?? medWeight) / 100;

    const res = await onRunSimulation({
      name: `What-If (Med ${md >= 0 ? '+' : ''}${md}, Surge ${r.toFixed(1)}km)`,
      threat_updates: [
        {
          threat_id: t01.id,
          center: r >= 3.8 ? { x: 7.0, y: 1.5 } : t01.center,
          radius_km: r,
          severity: Math.min(0.98, Number((0.45 + r * 0.1).toFixed(2))),
          active: true,
        },
      ],
      depot_stock_delta: {
        medical: md,
        water: wd,
        power: 0,
      },
      weights: {
        medical: mw,
        water: Number(((1 - mw) * 0.42).toFixed(2)),
        power: Number(((1 - mw) * 0.28).toFixed(2)),
        equity: 0.16,
        feasibility: 0.14,
      },
    });
    if (res) setResult(res);
    setRunning(false);
  };

  // Run an initial non-destructive baseline simulation once threats load
  useEffect(() => {
    if (threats.length && !result) {
      executeSim();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threats.length]);

  const beforePct = result?.before?.metrics?.overall_fulfillment_pct ?? 0;
  const afterPct = result?.after?.metrics?.overall_fulfillment_pct ?? 0;
  const deltaPct = result?.comparison?.fulfillment_delta_pct ?? 0;
  const equityDelta = result?.comparison?.equity_delta ?? 0;

  const compareChartData = result
    ? [
        {
          metric: 'Overall',
          Before: result.before.metrics.overall_fulfillment_pct,
          After: result.after.metrics.overall_fulfillment_pct,
        },
        {
          metric: 'Medical',
          Before: result.before.metrics.medical_fulfillment_pct,
          After: result.after.metrics.medical_fulfillment_pct,
        },
        {
          metric: 'Water',
          Before: result.before.metrics.water_fulfillment_pct,
          After: result.after.metrics.water_fulfillment_pct,
        },
        {
          metric: 'Power',
          Before: result.before.metrics.power_fulfillment_pct,
          After: result.after.metrics.power_fulfillment_pct,
        },
      ]
    : [];

  return (
    <section className="panel" id="section-simulator" aria-label="What-If Scenario Simulator">
      <div className="panel-head">
        <h3>
          <FlaskConical size={13} color="#75d9e9" />
          Scenario simulator
        </h3>
        <span className="micro">WHAT-IF ANALYSIS</span>
      </div>

      <div className="panel-body">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 14px' }}>
          <div className="slider-row" style={{ marginBottom: 6 }}>
            <div className="slider-head">
              <span style={{ color: '#8c9ba9' }}>Medical stock delta</span>
              <span className="mono" style={{ color: medDelta >= 0 ? '#7cde98' : '#f47573' }}>
                {medDelta >= 0 ? `+${medDelta}` : medDelta} kits
              </span>
            </div>
            <input
              type="range"
              className="tac-slider"
              min={-60}
              max={80}
              step={5}
              value={medDelta}
              onChange={(e) => setMedDelta(Number(e.target.value))}
            />
          </div>

          <div className="slider-row" style={{ marginBottom: 6 }}>
            <div className="slider-head">
              <span style={{ color: '#8c9ba9' }}>Water stock delta</span>
              <span className="mono" style={{ color: waterDelta >= 0 ? '#7cde98' : '#f47573' }}>
                {waterDelta >= 0 ? `+${waterDelta}` : waterDelta} L
              </span>
            </div>
            <input
              type="range"
              className="tac-slider"
              min={-600}
              max={1000}
              step={100}
              value={waterDelta}
              onChange={(e) => setWaterDelta(Number(e.target.value))}
            />
          </div>

          <div className="slider-row" style={{ marginBottom: 6 }}>
            <div className="slider-head">
              <span style={{ color: '#8c9ba9' }}>Surge radius (T01)</span>
              <span className="mono" style={{ color: '#e5b65e' }}>
                {threatRadius.toFixed(1)} km
              </span>
            </div>
            <input
              type="range"
              className="tac-slider"
              min={15}
              max={55}
              value={Math.round(threatRadius * 10)}
              onChange={(e) => setThreatRadius(Number(e.target.value) / 10)}
            />
          </div>

          <div className="slider-row" style={{ marginBottom: 6 }}>
            <div className="slider-head">
              <span style={{ color: '#8c9ba9' }}>Medical triage weight</span>
              <span className="mono" style={{ color: '#75d9e9' }}>
                {medWeight}%
              </span>
            </div>
            <input
              type="range"
              className="tac-slider"
              min={15}
              max={65}
              step={5}
              value={medWeight}
              onChange={(e) => setMedWeight(Number(e.target.value))}
            />
          </div>
        </div>

        <button
          type="button"
          className="btn-cyan"
          style={{ width: '100%', marginTop: 4 }}
          disabled={running}
          onClick={() => executeSim()}
        >
          <Play size={12} />
          {running ? 'Simulating non-destructive counterfactual...' : 'Run What-If Simulation'}
        </button>

        {/* Before / After Comparison Box */}
        <div className="sim-compare">
          <div>
            <div className="micro" style={{ fontSize: 8 }}>
              BASELINE
            </div>
            <div className="sim-num">{beforePct.toFixed(1)}%</div>
          </div>
          <div className="sim-divider" />
          <div>
            <div className="micro" style={{ fontSize: 8, color: '#75d9e9' }}>
              PREDICTED
            </div>
            <div className="sim-num" style={{ color: '#9de7e9' }}>
              {afterPct.toFixed(1)}%
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div
              className="mono"
              style={{
                fontSize: 16,
                fontWeight: 600,
                color: deltaPct >= 0 ? '#7cde98' : '#f47573',
              }}
            >
              {deltaPct >= 0 ? `+${deltaPct.toFixed(1)}%` : `${deltaPct.toFixed(1)}%`}
            </div>
            <div className="micro" style={{ fontSize: 7.5 }}>
              FULFILLMENT DELTA · EQ {equityDelta >= 0 ? `+${equityDelta}` : equityDelta}
            </div>
          </div>
        </div>

        {result?.comparison?.newly_blocked_routes?.length > 0 && (
          <div className="alert-item" style={{ marginTop: 8, fontSize: 10 }}>
            Newly blocked in scenario: {result.comparison.newly_blocked_routes.join(', ')}
          </div>
        )}

        {/* Before/After Recharts Mini Chart */}
        {compareChartData.length > 0 && (
          <div style={{ width: '100%', height: 145, marginTop: 10 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={compareChartData} margin={{ top: 6, right: 6, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2d3b" vertical={false} />
                <XAxis dataKey="metric" stroke="#758493" tick={{ fontSize: 9, fill: '#8c9ba9' }} />
                <YAxis domain={[0, 100]} stroke="#758493" tick={{ fontSize: 9, fill: '#8c9ba9' }} />
                <Tooltip
                  contentStyle={{
                    background: '#0e1923',
                    border: '1px solid #2c4557',
                    fontSize: 10,
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 9 }} />
                <Bar dataKey="Before" fill="#466075" radius={[2, 2, 0, 0]} />
                <Bar dataKey="After" fill="#75d9e9" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="micro" style={{ marginTop: 6, fontSize: 7.5, color: '#5b6f80' }}>
          Non-destructive state clone · Illustrative crisis model
        </div>
      </div>
    </section>
  );
}
