import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, CloudRain, Play, TrendingUp } from 'lucide-react';
import { TacticalMap } from './TacticalMap';

export function WhatIfPage({
  sectors,
  routes,
  threats,
  vehicles,
  currentPlan,
  selectedSectorId,
  onSelectSector,
  onRunSimulation,
  onApplyThreatLive,
}) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [medDelta, setMedDelta] = useState(0);
  const [waterDelta, setWaterDelta] = useState(0);
  const [threatRadius, setThreatRadius] = useState(3.5);
  const [fairnessBlend, setFairnessBlend] = useState(50); // 0 = Sickest First, 100 = Cover Most People
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [activeScenario, setActiveScenario] = useState(null);

  const runPreset = async (presetKey, label, payload) => {
    setRunning(true);
    setActiveScenario(label);
    const res = await onRunSimulation(payload);
    if (res) setResult(res);
    setRunning(false);
  };

  const handleRoadBlocked = () =>
    runPreset('road', 'Road to Village 2 - Roha Blocked', {
      name: 'Road Blocked (Roha Corridor)',
      threat_updates: [
        {
          threat_id: 'T01',
          center: { x: 7.0, y: 1.5 },
          radius_km: 3.5,
          severity: 0.92,
          active: true,
        },
      ],
    });

  const handleFloodExpands = () =>
    runPreset('flood', 'Flood Zone Expands (5.5 km)', {
      name: 'Flood Zone Expands',
      threat_updates: [
        {
          threat_id: 'T01',
          center: { x: 8.5, y: -1.0 },
          radius_km: 5.5,
          severity: 0.95,
          active: true,
        },
      ],
    });

  const handleDemandSpike = () => {
    const s04 = sectors.find((s) => s.id === 'S04');
    return runPreset('demand', 'Demand Spike in Village 4 - Mahad Old Town', {
      name: 'Demand Spike in Village 4',
      threat_updates: [],
      sector_demand_override: s04
        ? {
            S04: {
              medical: s04.target_levels.medical + 30,
              water: s04.target_levels.water + 400,
              power: s04.target_levels.power + 60,
            },
          }
        : undefined,
    });
  };

  const handleAdvancedRun = () => {
    const urgencyW = Number((0.65 - (fairnessBlend / 100) * 0.35).toFixed(2));
    const equityW = Number((0.15 + (fairnessBlend / 100) * 0.35).toFixed(2));
    return runPreset('custom', `Custom Test (${threatRadius.toFixed(1)} km flood, Med ${medDelta >= 0 ? '+' : ''}${medDelta}, Fairness ${fairnessBlend}%)`, {
      name: 'Custom What-If',
      threat_updates: [
        {
          threat_id: 'T01',
          center: threatRadius >= 3.5 ? { x: 7.0, y: 1.5 } : { x: 11.0, y: -1.5 },
          radius_km: threatRadius,
          severity: 0.88,
          active: true,
        },
      ],
      depot_stock_delta: { medical: medDelta, water: waterDelta, power: 0 },
      weights: {
        urgency_weight: urgencyW,
        equity_weight: equityW,
        feasibility_weight: 0.2,
      },
    });
  };

  const beforePct = result?.before?.metrics?.overall_fulfillment_pct ?? 0;
  const afterPct = result?.after?.metrics?.overall_fulfillment_pct ?? 0;
  const deltaPct = result?.comparison?.fulfillment_delta_pct ?? 0;

  // Build simulated threats/routes for side-by-side map preview
  const simBlockedIds = result?.comparison?.newly_blocked_routes || [];
  const simRoutes = routes.map((r) =>
    simBlockedIds.includes(r.id) ? { ...r, blocked: true } : r
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="panel">
        <div className="panel-head" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ fontSize: 16 }}>Test What-If Scenarios (Safe Preview)</h3>
            <div style={{ fontSize: 12, color: '#475569' }}>
              Try a crisis change without touching your real plan. Pick one of the 3 quick tests below.
            </div>
          </div>
          <button
            type="button"
            className="btn-outline"
            onClick={() => setAdvancedOpen((v) => !v)}
          >
            {advancedOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            Advanced
          </button>
        </div>

        <div className="panel-body">
          {/* 3 Big Scenario Buttons */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
            <button
              type="button"
              className="btn-outline"
              style={{ padding: '16px 14px', flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', borderWidth: 2, borderColor: activeScenario?.includes('Road') ? '#16A34A' : '#DCD9CC' }}
              disabled={running}
              onClick={handleRoadBlocked}
            >
              <AlertTriangle size={20} color="#DC2626" />
              <strong style={{ fontSize: 14, color: '#112D1E' }}>Road Blocked</strong>
              <span style={{ fontSize: 12, color: '#4B5D52', fontWeight: 400 }}>
                See what happens if the road to Village 2 - Roha closes.
              </span>
            </button>

            <button
              type="button"
              className="btn-outline"
              style={{ padding: '16px 14px', flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', borderWidth: 2, borderColor: activeScenario?.includes('Flood') ? '#16A34A' : '#DCD9CC' }}
              disabled={running}
              onClick={handleFloodExpands}
            >
              <CloudRain size={20} color="#D97706" />
              <strong style={{ fontSize: 14, color: '#112D1E' }}>Flood Zone Expands</strong>
              <span style={{ fontSize: 12, color: '#4B5D52', fontWeight: 400 }}>
                Expand the coastal flood zone to 5.5 km and check blocked roads.
              </span>
            </button>

            <button
              type="button"
              className="btn-outline"
              style={{ padding: '16px 14px', flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', borderWidth: 2, borderColor: activeScenario?.includes('Demand') ? '#16A34A' : '#DCD9CC' }}
              disabled={running}
              onClick={handleDemandSpike}
            >
              <TrendingUp size={20} color="#16A34A" />
              <strong style={{ fontSize: 14, color: '#112D1E' }}>Demand Spike</strong>
              <span style={{ fontSize: 12, color: '#4B5D52', fontWeight: 400 }}>
                More sick people arrive in Village 4 - Mahad Old Town.
              </span>
            </button>
          </div>

          {advancedOpen && (
            <div style={{ marginTop: 14, padding: 14, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                <div>
                  <div className="slider-head">
                    <span>Medicine stock change</span>
                    <strong className="mono">{medDelta >= 0 ? `+${medDelta}` : medDelta} kits</strong>
                  </div>
                  <input type="range" className="tac-slider" min={-60} max={80} step={5} value={medDelta} onChange={(e) => setMedDelta(Number(e.target.value))} />
                </div>
                <div>
                  <div className="slider-head">
                    <span>Water stock change</span>
                    <strong className="mono">{waterDelta >= 0 ? `+${waterDelta}` : waterDelta} L</strong>
                  </div>
                  <input type="range" className="tac-slider" min={-600} max={1000} step={100} value={waterDelta} onChange={(e) => setWaterDelta(Number(e.target.value))} />
                </div>
                <div>
                  <div className="slider-head">
                    <span>Flood zone size</span>
                    <strong className="mono">{threatRadius.toFixed(1)} km</strong>
                  </div>
                  <input type="range" className="tac-slider" min={15} max={60} value={Math.round(threatRadius * 10)} onChange={(e) => setThreatRadius(Number(e.target.value) / 10)} />
                </div>
                <div>
                  <div className="slider-head">
                    <span>Fairness (Sickest ↔ Most People)</span>
                    <strong className="mono">{fairnessBlend}%</strong>
                  </div>
                  <input type="range" className="tac-slider" min={0} max={100} step={10} value={fairnessBlend} onChange={(e) => setFairnessBlend(Number(e.target.value))} />
                </div>
              </div>
              <button type="button" className="btn-primary" style={{ marginTop: 8 }} disabled={running} onClick={handleAdvancedRun}>
                <Play size={13} /> Run Custom Test
              </button>
            </div>
          )}

          {/* Before vs After Numbers */}
          {result && (
            <>
              {result.using_remaining_stock_only && (
                <div style={{ marginTop: 12, padding: '9px 12px', borderRadius: 8, background: '#FEF3C7', border: '1px solid #F59E0B', fontSize: 12.5, color: '#78350F' }}>
                  <strong>Note:</strong> Live depot stock was already committed, so this What-If test simulated from fresh initial stock to show real trade-offs.
                </div>
              )}
              <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                <div style={{ padding: 14, borderRadius: 8, background: '#F3EBDD', border: '1px solid #E3DAC7' }}>
                  <div className="micro" style={{ color: '#62665D' }}>BEFORE (STARTING PLAN)</div>
                  <div className="mono" style={{ fontSize: 22, fontWeight: 700, marginTop: 4, color: '#073F2B' }}>{beforePct.toFixed(1)}% needs met</div>
                  <div style={{ fontSize: 12, color: '#62665D' }}>{result.before.allocations.length} deliveries</div>
                </div>
                <div style={{ padding: 14, borderRadius: 8, background: '#E6F4EC', border: '1px solid #16834F' }}>
                  <div className="micro" style={{ color: '#075B38', fontWeight: 700 }}>AFTER ({activeScenario})</div>
                  <div className="mono" style={{ fontSize: 22, fontWeight: 700, color: '#073F2B', marginTop: 4 }}>{afterPct.toFixed(1)}% needs met</div>
                  <div style={{ fontSize: 12, color: '#20251F' }}>
                    Change: <strong style={{ color: deltaPct >= 0 ? '#075B38' : '#C94C4C' }}>{deltaPct >= 0 ? `+${deltaPct}%` : `${deltaPct}%`}</strong> ·{' '}
                    {simBlockedIds.length > 0 ? `Newly blocked: ${simBlockedIds.join(', ')}` : 'No new roads blocked'}
                  </div>
                  {deltaPct === 0 && simBlockedIds.length === 0 && (
                    <div style={{ fontSize: 11, color: '#62665D', marginTop: 4 }}>
                      Why nothing changed: Current vehicles and open roads could still carry the same amount.
                    </div>
                  )}
                </div>
                {simBlockedIds.length > 0 && onApplyThreatLive && (
                  <div style={{ padding: 14, borderRadius: 8, background: '#FEE2E2', border: '1px solid #EF4444', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ fontSize: 12, color: '#7F1D1D', fontWeight: 600 }}>
                      Apply this blocked road live and let AI re-plan?
                    </div>
                    <button
                      type="button"
                      className="btn-danger-outline"
                      onClick={() =>
                        onApplyThreatLive({
                          threat_id: 'T01',
                          center: { x: 7.0, y: 1.5 },
                          radius_km: 3.5,
                          severity: 0.92,
                          active: true,
                        })
                      }
                    >
                      Block Road Live &amp; Re-Plan
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Before vs After Side-by-Side Map */}
      <div className="lower-grid">
        <div>
          <div className="micro" style={{ marginBottom: 6, fontWeight: 700 }}>BEFORE (CURRENT MAP)</div>
          <TacticalMap
            sectors={sectors}
            routes={routes}
            threats={threats}
            vehicles={vehicles}
            currentPlan={result?.before || currentPlan}
            selectedSectorId={selectedSectorId}
            onSelectSector={onSelectSector}
          />
        </div>
        <div>
          <div className="micro" style={{ marginBottom: 6, fontWeight: 700, color: '#2563EB' }}>
            AFTER ({activeScenario || 'SELECT A TEST ABOVE'})
          </div>
          <TacticalMap
            sectors={sectors}
            routes={simRoutes}
            threats={threats}
            vehicles={vehicles}
            currentPlan={result?.after || currentPlan}
            selectedSectorId={selectedSectorId}
            onSelectSector={onSelectSector}
            threatRadiusScale={activeScenario?.includes('Flood') ? 2.2 : activeScenario?.includes('Road') ? 1.4 : 1}
          />
        </div>
      </div>
    </div>
  );
}
