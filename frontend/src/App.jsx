import { useState } from 'react';
import { AlertTriangle, Clock, RotateCcw, Sparkles, X } from 'lucide-react';
import { soundEngine } from './utils/soundEngine';
import { useCommandCenter } from './hooks/useCommandCenter';
import { Sidebar } from './components/Sidebar';
import { HeaderBar } from './components/HeaderBar';
import { KpiCards } from './components/KpiCards';
import { TacticalMap } from './components/TacticalMap';
import { StepFlowBar } from './components/StepFlowBar';
import { DeliveryPlanPage } from './components/DeliveryPlanPage';
import { WhatIfPage } from './components/WhatIfPage';
import { DecisionHistoryPanel } from './components/DecisionHistoryPanel';
import { GuidedDemoBar } from './components/GuidedDemoBar';
import { LandingPage } from './components/LandingPage';
import { ProjectGuideModal } from './components/ProjectGuideModal';
import {
  ConnectionModal,
  ModifyPlanModal,
  RejectPlanModal,
} from './components/PlanActionModals';

const VILLAGE_SITUATIONS = {
  S01: {
    type: 'Coastal Surge',
    summary: 'High-tide storm surge breached coastal bunds; water level rose 2.8 ft near Alibaug Clinic and drinking water wells are saline-contaminated.',
  },
  S02: {
    type: 'Severe Flood',
    summary: 'Kundalika River overflowed after sustained rainfall; ground-floor homes in Roha Lowlands submerged up to 3.5 ft and main approach road is blocked (T01).',
  },
  S03: {
    type: 'River Swell',
    summary: 'Bhogavati tributary water level is 1.4 ft above normal; precautionary flood watch active along Pen Riverbank shelters.',
  },
  S04: {
    type: 'Flash Flood',
    summary: 'Savitri River surged past danger mark; Mahad Old Town health post is running on low generator power with critical medical kit shortage.',
  },
  S05: {
    type: 'Bridge Waterlogging',
    summary: 'Nagothane Bridge approaches are waterlogged (2.1 ft); heavy transport slowed and local backup power units are depleting.',
  },
  S06: {
    type: 'Landslide & Outage',
    summary: 'Hillside runoff near Murud Highlands damaged feeder lines; road access remains open for 4x4 rescue trucks but power reserves are low.',
  },
  S07: {
    type: 'Severe Waterlogging',
    summary: 'Heavy downpour inundated Mangaon Hub relief camp (2.9 ft waterlogging); urgent demand for clean drinking water and trauma kits.',
  },
  S08: {
    type: 'Minor Runoff',
    summary: 'Localized street drainage overflow in Pali Suburb (0.8 ft); clinics remain operational with moderate water and power reserves.',
  },
};

export default function App() {
  const cc = useCommandCenter();

  const [view, setView] = useState('landing'); // 'landing' | 'command'
  const [activeNav, setActiveNav] = useState('overview'); // 'overview' | 'plan' | 'whatif' | 'history'

  const [modifyOpen, setModifyOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [connOpen, setConnOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [planningStage, setPlanningStage] = useState(null);
  const [roadFlash, setRoadFlash] = useState(false);
  const [demoActive, setDemoActive] = useState(false);
  const [demoPaused, setDemoPaused] = useState(false);
  const [demoStepIdx, setDemoStepIdx] = useState(0);

  const handleSelectNav = (itemOrId, scrollTargetId = null) => {
    const id = typeof itemOrId === 'string' ? itemOrId : itemOrId.id;
    setActiveNav(id);
    setMobileMenuOpen(false);
    if (scrollTargetId) {
      window.setTimeout(() => {
        const el = document.getElementById(scrollTargetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 90);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleMakePlanWithRadar = async (trigger = 'command_center_button') => {
    soundEngine.playRadarSweep();
    setPlanningStage('Checking villages...');
    await new Promise((r) => setTimeout(r, 260));
    soundEngine.playAiAnalysis();
    setPlanningStage('Checking roads & danger zones...');
    await new Promise((r) => setTimeout(r, 260));
    setPlanningStage('Sharing supplies fairly...');
    await cc.refreshAllocation(trigger);
    soundEngine.playPlanReady();
    setPlanningStage(null);
    setActiveNav('plan');
  };

  const triggerRoadFlash = () => {
    setRoadFlash(true);
    window.setTimeout(() => setRoadFlash(false), 950);
  };

  if (view === 'landing') {
    return (
      <>
        <LandingPage
          depot={cc.depot}
          onLaunchCommandCenter={() => setView('command')}
          onRunExample={(payload) =>
            cc.runSimulation(
              payload || {
                name: '3-Village Disaster Example (Simulated)',
                threat_updates: [],
              }
            )
          }
        />
        <ProjectGuideModal
          open={guideOpen}
          onClose={() => setGuideOpen(false)}
          onLaunchCommandCenter={() => setView('command')}
        />
      </>
    );
  }

  // Top 3 urgent villages + forecast warnings for Command Center
  const urgentVillages = [...cc.sectors]
    .sort((a, b) => {
      const rank = { critical: 0, elevated: 1, stable: 2 };
      return (rank[a.status] ?? 2) - (rank[b.status] ?? 2) || b.vulnerability - a.vulnerability;
    })
    .slice(0, 3);

  const forecastWarnings = (cc.predictions?.predictions || [])
    .filter((p) => p.earliest_hours_until_critical !== null && p.earliest_hours_until_critical <= 12)
    .slice(0, 3);

  return (
    <div className="shell">
      {roadFlash && <div className="edge-flash" aria-hidden="true" />}

      {planningStage && (
        <div className="radar-overlay" role="status" aria-live="polite">
          <div style={{ textAlign: 'center', color: '#F8FAFC' }}>
            <div className="radar-circle">
              <div className="radar-sweep" />
            </div>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>AI Rescue Planner</div>
            <div className="mono" style={{ fontSize: 13, color: '#93C5FD' }}>{planningStage}</div>
          </div>
        </div>
      )}

      <div className={mobileMenuOpen ? 'sidebar-wrap open' : 'sidebar-wrap'}>
        <Sidebar
          activeNav={activeNav}
          onSelectNav={handleSelectNav}
          mode={cc.mode}
          wsStatus={cc.wsStatus}
          error={cc.error}
          onOpenConnectionModal={() => setConnOpen(true)}
          onGoLanding={() => setView('landing')}
        />
      </div>

      <div className="content-wrap">
        <HeaderBar
          utcNow={cc.utcNow}
          alerts={cc.alerts}
          mode={cc.mode}
          wsStatus={cc.wsStatus}
          error={cc.error}
          onOpenConnectionModal={() => setConnOpen(true)}
          onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
        />

        {cc.toast && (
          <div className={`toast-bar ${cc.toast.tone}`} role="status">
            <span style={{ flex: 1 }}>{cc.toast.message}</span>
            <button
              type="button"
              onClick={() => cc.setToast(null)}
              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}
              aria-label="Dismiss notification"
            >
              <X size={13} />
            </button>
          </div>
        )}

        <main className="main" id="section-overview">
          {/* Server waking up / offline banner */}
          {cc.error && (
            <div className="error-banner" role="alert">
              <span>
                <strong>Server is waking up or offline:</strong> {cc.error}
              </span>
              <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                <button type="button" className="btn-outline" onClick={cc.loadLiveData}>
                  Retry Connection
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    cc.setMode('mock');
                    cc.setError(null);
                  }}
                >
                  Use Example Mode
                </button>
              </div>
            </div>
          )}

          {/* Step Guide Bar: 1 See the crisis > 2 Make plan > 3 Check reasons > 4 Approve > 5 Track delivery */}
          <StepFlowBar
            currentPlan={cc.currentPlan}
            activeNav={activeNav}
            onNavigate={handleSelectNav}
          />

          <GuidedDemoBar
            cc={cc}
            active={demoActive}
            setActive={setDemoActive}
            paused={demoPaused}
            setPaused={setDemoPaused}
            stepIdx={demoStepIdx}
            setStepIdx={setDemoStepIdx}
            onNavigate={handleSelectNav}
            onTriggerRoadFlash={triggerRoadFlash}
          />

          {cc.isLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="stats-grid">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="skeleton" style={{ height: 92 }} />
                ))}
              </div>
              <div className="skeleton" style={{ height: 390 }} />
            </div>
          ) : (
            <>
              {/* PAGE 1: COMMAND CENTER */}
              {activeNav === 'overview' && (
                <>
                  {cc.depot &&
                    cc.depot.available.medical === 0 &&
                    cc.depot.available.water === 0 &&
                    cc.depot.available.power === 0 && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                          flexWrap: 'wrap',
                          padding: '10px 14px',
                          borderRadius: 10,
                          background: '#FFFBEB',
                          border: '1px solid #F59E0B',
                          color: '#92400E',
                          fontSize: 13,
                        }}
                      >
                        <span>
                          <strong>Depot stock depleted (0 left):</strong> All supplies from the previous simulation run were delivered. Reset to start a fresh rescue round.
                        </span>
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ padding: '6px 14px', fontSize: 12 }}
                          disabled={cc.isBusy}
                          onClick={cc.resetSimulation}
                        >
                          <RotateCcw size={13} /> Reset & Restock Depot
                        </button>
                      </div>
                    )}

                  <KpiCards sectors={cc.sectors} depot={cc.depot} mode={cc.mode} />

                  <div className="workspace-grid">
                    <TacticalMap
                      sectors={cc.sectors}
                      routes={cc.routes}
                      threats={cc.threats}
                      vehicles={cc.vehicles}
                      currentPlan={cc.currentPlan}
                      selectedSectorId={cc.selectedSectorId}
                      onSelectSector={(id) => {
                        soundEngine.playVillageSelect();
                        cc.setSelectedSectorId(id);
                      }}
                    />

                    {/* Right Column: Top 3 Urgent Villages + Forecast Warnings + Large Make AI Plan Button */}
                    <section className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
                      <div className="panel-head">
                        <h3>Top 3 Urgent Villages</h3>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '4px 10px', fontSize: 11 }}
                          disabled={cc.isBusy}
                          onClick={cc.resetSimulation}
                        >
                          <RotateCcw size={12} /> Reset
                        </button>
                      </div>

                      <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {urgentVillages.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => cc.setSelectedSectorId(v.id)}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '10px 12px',
                                borderRadius: 8,
                                border: `1px solid ${v.id === cc.selectedSectorId ? '#2563EB' : '#E2E8F0'}`,
                                background: v.id === cc.selectedSectorId ? '#EFF6FF' : '#F8FAFC',
                                cursor: 'pointer',
                                textAlign: 'left',
                              }}
                            >
                              <div>
                                <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0F172A' }}>{v.name}</div>
                                <div style={{ fontSize: 11.5, color: '#475569' }}>
                                  {v.population.toLocaleString()} people · Med {v.current_levels.medical}/{v.target_levels.medical} · Water {v.current_levels.water}/{v.target_levels.water}L
                                </div>
                              </div>
                              <span className={`pill ${v.status === 'critical' ? 'critical' : v.status === 'elevated' ? 'warning' : 'normal'}`}>
                                {v.status === 'critical' ? 'URGENT' : v.status === 'elevated' ? 'SOON' : 'SAFE'}
                              </span>
                            </button>
                          ))}
                        </div>

                        {/* Selected Village Situation Description (Simulated) */}
                        {(() => {
                          const activeVillage =
                            cc.sectors.find((s) => s.id === cc.selectedSectorId) || urgentVillages[0];
                          if (!activeVillage) return null;
                          const sit = VILLAGE_SITUATIONS[activeVillage.id] || {
                            type: 'Disaster Alert',
                            summary: 'Active emergency monitoring and resource coordination in progress.',
                          };
                          const medGap = Math.max(0, activeVillage.target_levels.medical - activeVillage.current_levels.medical);
                          const waterGap = Math.max(0, activeVillage.target_levels.water - activeVillage.current_levels.water);
                          const powerGap = Math.max(0, activeVillage.target_levels.power - activeVillage.current_levels.power);
                          return (
                            <div
                              style={{
                                padding: 11,
                                borderRadius: 8,
                                background: '#FAF9F5',
                                border: '1px solid #DCD9CC',
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                                <span style={{ fontSize: 12, fontWeight: 700, color: '#073F2B' }}>
                                  {activeVillage.name}
                                </span>
                                <span
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 700,
                                    padding: '2px 7px',
                                    borderRadius: 999,
                                    background: '#FEF3C7',
                                    border: '1px solid #D97706',
                                    color: '#78350F',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {sit.type} (Simulated)
                                </span>
                              </div>
                              <p style={{ margin: '0 0 8px', fontSize: 11.5, lineHeight: 1.45, color: '#334155' }}>
                                {sit.summary}
                              </p>
                              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 11, color: '#475569' }}>
                                <span><strong>Affected:</strong> {activeVillage.population.toLocaleString()}</span>
                                <span><strong>Gap:</strong> {medGap} med · {waterGap}L · {powerGap} kWh</span>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Forecast Warnings */}
                        {forecastWarnings.length > 0 && (
                          <div style={{ padding: 10, borderRadius: 8, background: '#FFFBEB', border: '1px solid #FDE68A', color: '#92400E' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                              <Clock size={13} /> Running Out Soon (Estimated)
                            </div>
                            {forecastWarnings.map((fw) => (
                              <div key={fw.sector_id} style={{ fontSize: 11.5, marginTop: 2 }}>
                                <AlertTriangle size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                                {fw.sector_name}: {fw.earliest_critical_resource === 'power' ? 'electricity' : fw.earliest_critical_resource}{' '}
                                {fw.earliest_hours_until_critical === 0 ? (
                                  <strong>Already out</strong>
                                ) : (
                                  <>runs out in <strong>{fw.earliest_hours_until_critical} hours</strong></>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <button
                            type="button"
                            className="btn-primary glow-cta"
                            style={{ width: '100%', padding: '14px 18px', fontSize: 15 }}
                            disabled={cc.isBusy}
                            onClick={() => handleMakePlanWithRadar('command_center_button')}
                          >
                            <Sparkles size={17} />
                            {cc.isBusy ? 'Making AI Plan...' : 'Make AI Plan'}
                          </button>

                          {cc.currentPlan && (
                            <button
                              type="button"
                              className="btn-outline"
                              style={{ width: '100%', padding: '9px 14px' }}
                              onClick={() => setActiveNav('plan')}
                            >
                              View Current Plan ({cc.currentPlan.allocations.length} deliveries)
                            </button>
                          )}
                        </div>
                      </div>
                    </section>
                  </div>

                  {/* Transparent Priority Ranking Matrix (0-100 Score) */}
                  <section className="panel" aria-label="Priority Ranking Matrix">
                    <div className="panel-head" style={{ flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        <h3>Priority Ranking Matrix (0–100 Transparent Score)</h3>
                        <div style={{ fontSize: 12, color: '#4B5D52' }}>
                          Formula: Urgency (45) + Population (35) + Resource Shortage (20)
                        </div>
                      </div>
                      <span className="pill warning">TRANSPARENT SCORING</span>
                    </div>
                    <div className="panel-body" style={{ padding: 0, overflowX: 'auto' }}>
                      <table className="sector-table">
                        <thead>
                          <tr>
                            <th>Rank</th>
                            <th>Village</th>
                            <th>Severity</th>
                            <th>People</th>
                            <th>Breakdown (Urg / Pop / Short)</th>
                            <th>Score</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[...cc.sectors]
                            .map((s) => {
                              const urgPts = s.status === 'critical' ? 45 : s.status === 'elevated' ? 28 : 12;
                              const popPts = Math.min(35, Math.round((s.population / 18200) * 35));
                              const medRatio = 1 - Math.min(1, s.current_levels.medical / Math.max(1, s.target_levels.medical));
                              const watRatio = 1 - Math.min(1, s.current_levels.water / Math.max(1, s.target_levels.water));
                              const pwrRatio = 1 - Math.min(1, s.current_levels.power / Math.max(1, s.target_levels.power));
                              const shortPts = Math.round(((medRatio + watRatio + pwrRatio) / 3) * 20);
                              const total = urgPts + popPts + shortPts;
                              return { s, urgPts, popPts, shortPts, total };
                            })
                            .sort((a, b) => b.total - a.total)
                            .map(({ s, urgPts, popPts, shortPts, total }, idx) => (
                              <tr
                                key={s.id}
                                onClick={() => cc.setSelectedSectorId(s.id)}
                                style={{
                                  cursor: 'pointer',
                                  background: s.id === cc.selectedSectorId ? '#EFF6FF' : undefined,
                                }}
                              >
                                <td className="mono" style={{ fontWeight: 700 }}>#{idx + 1}</td>
                                <td style={{ fontWeight: 600, color: '#112D1E' }}>{s.name}</td>
                                <td>
                                  <span className={`pill ${s.status === 'critical' ? 'critical' : s.status === 'elevated' ? 'warning' : 'normal'}`}>
                                    {s.status === 'critical' ? 'URGENT' : s.status === 'elevated' ? 'SOON' : 'SAFE'}
                                  </span>
                                </td>
                                <td className="mono">{s.population.toLocaleString()}</td>
                                <td className="mono" style={{ fontSize: 12 }}>
                                  {urgPts} / {popPts} / {shortPts}
                                </td>
                                <td style={{ minWidth: 140 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <div style={{ flex: 1, height: 7, borderRadius: 999, background: '#E2E8F0', overflow: 'hidden', display: 'flex' }}>
                                      <span style={{ width: `${urgPts}%`, background: '#DC2626' }} />
                                      <span style={{ width: `${popPts}%`, background: '#D97706' }} />
                                      <span style={{ width: `${shortPts}%`, background: '#2563EB' }} />
                                    </div>
                                    <strong className="mono" style={{ fontSize: 12.5 }}>{total}</strong>
                                  </div>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </>
              )}

              {/* PAGE 2: DELIVERY PLAN */}
              {activeNav === 'plan' && (
                <DeliveryPlanPage
                  currentPlan={cc.currentPlan}
                  previousPlan={cc.previousPlan}
                  depot={cc.depot}
                  vehicles={cc.vehicles}
                  routes={cc.routes}
                  isBusy={cc.isBusy}
                  onMakePlan={handleMakePlanWithRadar}
                  onApprove={cc.approvePlan}
                  onOpenModify={() => setModifyOpen(true)}
                  onOpenReject={() => setRejectOpen(true)}
                  onAdvanceDelivery={cc.advanceDelivery}
                  onDispatchAll={cc.dispatchAll}
                  onDeliverAll={cc.deliverAll}
                  onReset={cc.resetSimulation}
                  onRestock={cc.restockDepot}
                />
              )}

              {/* PAGE 3: WHAT-IF */}
              {activeNav === 'whatif' && (
                <WhatIfPage
                  sectors={cc.sectors}
                  routes={cc.routes}
                  threats={cc.threats}
                  vehicles={cc.vehicles}
                  currentPlan={cc.currentPlan}
                  selectedSectorId={cc.selectedSectorId}
                  onSelectSector={cc.setSelectedSectorId}
                  onRunSimulation={cc.runSimulation}
                  onApplyThreatLive={async (payload) => {
                    await cc.updateThreat(payload);
                    setActiveNav('plan');
                  }}
                />
              )}

              {/* PAGE 4: HISTORY */}
              {activeNav === 'history' && <DecisionHistoryPanel history={cc.history} />}
            </>
          )}
        </main>
      </div>

      {/* Modals */}
      <ModifyPlanModal
        open={modifyOpen}
        plan={cc.currentPlan}
        vehicles={cc.vehicles}
        isBusy={cc.isBusy}
        onClose={() => setModifyOpen(false)}
        onSubmit={cc.modifyPlan}
      />

      <RejectPlanModal
        open={rejectOpen}
        plan={cc.currentPlan}
        isBusy={cc.isBusy}
        onClose={() => setRejectOpen(false)}
        onSubmit={cc.rejectPlan}
      />

      <ConnectionModal
        open={connOpen}
        mode={cc.mode}
        apiBaseUrl={cc.apiBaseUrl}
        wsUrl={cc.wsUrl}
        wsStatus={cc.wsStatus}
        onTestHealth={cc.testBackendConnection}
        onClose={() => setConnOpen(false)}
        onSave={({ mode, apiBaseUrl, wsUrl }) => {
          cc.setApiBaseUrl(apiBaseUrl);
          cc.setWsUrl(wsUrl);
          cc.setMode(mode);
          cc.showToast(
            mode === 'live' ? `Switched to Live Server (${apiBaseUrl})` : 'Switched to Example Mode'
          );
        }}
      />

      <ProjectGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
