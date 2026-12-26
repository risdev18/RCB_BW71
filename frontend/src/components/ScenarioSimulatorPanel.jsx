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

export function ScenarioSimulatorPanel({ threats, sectors = [], onRunSimulation }) {
  const [medDelta, setMedDelta] = useState(20);
  const [waterDelta, setWaterDelta] = useState(300);
  const [powerDelta, setPowerDelta] = useState(0);
  const [threatRadius, setThreatRadius] = useState(3.5);
  const [threatTarget, setThreatTarget] = useState('T01'); // 'T01' | 'T02' | 'NEW'
  const [demandBoostSector, setDemandBoostSector] = useState('NONE');
  const [medWeight, setMedWeight] = useState(35);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);

  const executeSim = async () => {
    setRunning(true);
    const existingThreat = threats.find((t) => t.id === threatTarget) || {
      id: 'T01',
      center: { x: 11.0, y: -1.5 },
      severity: 0.55,
    };

    const threatUpdate =
      threatTarget === 'NEW'
        ? {
            name: 'Simulated Secondary Hazard',
            threat_type: 'aftershock',
            center: { x: -3.0, y: 4.0 },
            radius_km: threatRadius,
            severity: Math.min(0.98, Number((0.45 + threatRadius * 0.1).toFixed(2))),
            active: true,
          }
        : {
            threat_id: existingThreat.id,
            center: threatTarget === 'T01' && threatRadius >= 3.8 ? { x: 7.0, y: 1.5 } : existingThreat.center,
            radius_km: threatRadius,
            severity: Math.min(0.98, Number((0.45 + threatRadius * 0.1).toFixed(2))),
            active: true,
          };

    let sector_demand_override = undefined;
    if (demandBoostSector !== 'NONE') {
      const sec = sectors.find((s) => s.id === demandBoostSector);
      if (sec) {
        sector_demand_override = {
          [sec.id]: {
            medical: sec.target_levels.medical + 25,
            water: sec.target_levels.water + 300,
            power: sec.target_levels.power + 50,
          },
        };
      }
    }

    const mw = medWeight / 100;
    const res = await onRunSimulation({
      name: `What-If (${threatTarget} ${threatRadius.toFixed(1)}km, Med ${medDelta >= 0 ? '+' : ''}${medDelta})`,
      threat_updates: [threatUpdate],
      depot_stock_delta: {
        medical: medDelta,
        water: waterDelta,
        power: powerDelta,
      },
      sector_demand_override,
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
  const beforeUnits = result?.before?.metrics?.total_allocated_units ?? 0;
  const afterUnits = result?.after?.metrics?.total_allocated_units ?? 0;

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
          <FlaskConical size={13} color="#67E8F9" />
          Scenario simulator
        </h3>
        <span className="pill cyan" style={{ fontSize: 8 }}>NON-DESTRUCTIVE WHAT-IF</span>
      </div>

      <div className="panel-body">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 14px', marginBottom: 8 }}>
          <div>
            <label className="micro" style={{ display: 'block', marginBottom: 3 }}>TARGET THREAT</label>
            <select
              className="tac-input mono"
              style={{ padding: '4px 8px', fontSize: 10.5 }}
              value={threatTarget}
              onChange={(e) => setThreatTarget(e.target.value)}
            >
              {threats.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id} · {t.name}
                </option>
              ))}
              <option value="NEW">+ Add Simulated Threat Zone</option>
            </select>
          </div>

          <div>
            <label className="micro" style={{ display: 'block', marginBottom: 3 }}>DEMAND SPIKE SECTOR</label>
            <select
              className="tac-input mono"
              style={{ padding: '4px 8px', fontSize: 10.5 }}
              value={demandBoostSector}
              onChange={(e) => setDemandBoostSector(e.target.value)}
            >
              <option value="NONE">None (Baseline demand)</option>
              {sectors.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} · Surge (+25 Med / +300L / +50kWh)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 14px' }}>
          <div className="slider-row" style={{ marginBottom: 6 }}>
            <div className="slider-head">
              <span style={{ color: '#8c9ba9' }}>Medical stock delta</span>
              <span className="mono" style={{ color: medDelta >= 0 ? '#4ADE80' : '#FB7185' }}>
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
              <span className="mono" style={{ color: waterDelta >= 0 ? '#4ADE80' : '#FB7185' }}>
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
              <span style={{ color: '#8c9ba9' }}>Power stock delta</span>
              <span className="mono" style={{ color: powerDelta >= 0 ? '#4ADE80' : '#FB7185' }}>
                {powerDelta >= 0 ? `+${powerDelta}` : powerDelta} kWh
              </span>
            </div>
            <input
              type="range"
              className="tac-slider"
              min={-150}
              max={250}
              step={25}
              value={powerDelta}
              onChange={(e) => setPowerDelta(Number(e.target.value))}
            />
          </div>

          <div className="slider-row" style={{ marginBottom: 6 }}>
            <div className="slider-head">
              <span style={{ color: '#8c9ba9' }}>Threat radius ({threatTarget})</span>
              <span className="mono" style={{ color: '#FBBF24' }}>
                {threatRadius.toFixed(1)} km
              </span>
            </div>
            <input
              type="range"
              className="tac-slider"
              min={15}
              max={60}
              value={Math.round(threatRadius * 10)}
              onChange={(e) => setThreatRadius(Number(e.target.value) / 10)}
            />
          </div>

          <div className="slider-row" style={{ marginBottom: 6, gridColumn: '1 / -1' }}>
            <div className="slider-head">
              <span style={{ color: '#8c9ba9' }}>Medical triage weight</span>
              <span className="mono" style={{ color: '#67E8F9' }}>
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
          onClick={executeSim}
        >
          <Play size={12} />
          {running ? 'Simulating non-destructive counterfactual...' : 'Run What-If Simulation'}
        </button>

        <div className="sim-compare">
          <div>
            <div className="micro" style={{ fontSize: 8 }}>BASELINE</div>
            <div className="sim-num">{beforePct.toFixed(1)}%</div>
            <div className="micro" style={{ fontSize: 7.5 }}>{beforeUnits} units</div>
          </div>
          <div className="sim-divider" />
          <div>
            <div className="micro" style={{ fontSize: 8, color: '#67E8F9' }}>SIMULATED</div>
            <div className="sim-num" style={{ color: '#67E8F9' }}>{afterPct.toFixed(1)}%</div>
            <div className="micro" style={{ fontSize: 7.5 }}>{afterUnits} units</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div
              className="mono"
              style={{
                fontSize: 16,
                fontWeight: 600,
                color: deltaPct >= 0 ? '#4ADE80' : '#FB7185',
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

        {result?.comparison?.unmet_critical_after?.length > 0 && (
          <div className="alert-item warning" style={{ marginTop: 6, fontSize: 10 }}>
            Unmet critical sectors (after): {result.comparison.unmet_critical_after.join(', ')}
          </div>
        )}

        {compareChartData.length > 0 && (
          <div style={{ width: '100%', height: 150, marginTop: 10 }}>
            <ResponsiveContainer width="100%" height={145} minWidth={0}>
              <BarChart data={compareChartData} margin={{ top: 6, right: 6, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DB" vertical={false} />
                <XAxis dataKey="metric" stroke="#727873" tick={{ fontSize: 9.5, fill: '#202629' }} />
                <YAxis domain={[0, 100]} stroke="#727873" tick={{ fontSize: 9, fill: '#727873' }} />
                <Tooltip
                  contentStyle={{
                    background: '#202629',
                    border: '1px solid #343D42',
                    borderRadius: 6,
                    color: '#F2F0E9',
                    fontSize: 10,
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 9.5 }} />
                <Bar dataKey="Before" fill="#8E948E" radius={[2, 2, 0, 0]} />
                <Bar dataKey="After" fill="#E66B35" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="micro" style={{ marginTop: 6, fontSize: 7.5, color: '#6b7f91' }}>
          Non-destructive state clone · Live operational state is unchanged
        </div>
      </div>
    </section>
  );
}
