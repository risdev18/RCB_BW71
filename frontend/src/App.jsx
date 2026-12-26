import { useState } from 'react';
import { RefreshCw, RotateCcw, X } from 'lucide-react';
import { NAV_ITEMS } from './config/env';
import { useCommandCenter } from './hooks/useCommandCenter';
import { Sidebar } from './components/Sidebar';
import { HeaderBar } from './components/HeaderBar';
import { KpiCards } from './components/KpiCards';
import { TacticalMap } from './components/TacticalMap';
import { AiAllocationPanel } from './components/AiAllocationPanel';
import { InventoryPanel } from './components/InventoryPanel';
import { FleetPanel, ResourceDeliveryPanel } from './components/FleetDeliveryPanels';
import { ThreatMonitoringPanel } from './components/ThreatMonitoringPanel';
import { ScenarioSimulatorPanel } from './components/ScenarioSimulatorPanel';
import { AnalyticsCharts } from './components/AnalyticsCharts';
import { SectorIntelligencePanel } from './components/SectorIntelligencePanel';
import { DecisionHistoryPanel } from './components/DecisionHistoryPanel';
import { PreventionWindowCard, ResourceForecastPanel } from './components/ResourceForecastPanel';
import { AutoResponseStepper } from './components/AutoResponseStepper';
import { GuidedDemoBar } from './components/GuidedDemoBar';
import { LandingPage } from './components/LandingPage';
import { ProjectGuideModal } from './components/ProjectGuideModal';
import {
  ConnectionModal,
  ModifyPlanModal,
  RejectPlanModal,
} from './components/PlanActionModals';

export default function App() {
  const cc = useCommandCenter();

  const [view, setView] = useState('landing'); // 'landing' | 'command'
  const [activeNav, setActiveNav] = useState('overview');
  const [showAllPanels, setShowAllPanels] = useState(false);
  const [showThreatOverlay, setShowThreatOverlay] = useState(true);
  const [exclusionRadiusKm, setExclusionRadiusKm] = useState(1.0); // scale factor displayed as 2.0-10.0 km slider
  const [radiusDisplayKm, setRadiusDisplayKm] = useState(6.5);

  const [modifyOpen, setModifyOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [connOpen, setConnOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  const handleSelectNav = (item) => {
    setActiveNav(item.id);
    setShowAllPanels(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRadiusChange = (valKm) => {
    setRadiusDisplayKm(valKm);
    setExclusionRadiusKm(Number((valKm / 6.5).toFixed(2)));
  };

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeNav);
  const criticalAlertCount = cc.alerts.filter((a) => a.severity === 'critical').length;
  const imminentForecastCount = cc.predictions?.summary?.imminent_sectors?.length || 0;
  const selectedSector = cc.sectors.find((s) => s.id === cc.selectedSectorId) || cc.sectors[0] || null;

  if (view === 'landing') {
    return (
      <>
        <LandingPage
          onLaunchCommandCenter={() => setView('command')}
          onOpenGuide={() => setGuideOpen(true)}
        />
        <ProjectGuideModal
          open={guideOpen}
          onClose={() => setGuideOpen(false)}
          onLaunchCommandCenter={() => setView('command')}
        />
      </>
    );
  }

  return (
    <div className="shell">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        criticalAlertCount={criticalAlertCount}
        imminentForecastCount={imminentForecastCount}
        mode={cc.mode}
        wsStatus={cc.wsStatus}
        onOpenConnectionModal={() => setConnOpen(true)}
        onOpenGuide={() => setGuideOpen(true)}
      />

      <div className="content-wrap">
        <HeaderBar
          utcNow={cc.utcNow}
          alerts={cc.alerts}
          mode={cc.mode}
          wsStatus={cc.wsStatus}
          error={cc.error}
          onOpenConnectionModal={() => setConnOpen(true)}
          onGoLanding={() => setView('landing')}
          onOpenGuide={() => setGuideOpen(true)}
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
          {/* Error Banner with Retry & Demo Fallback */}
          {cc.error && (
            <div className="error-banner" role="alert">
              <span>{cc.error}</span>
              <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                {cc.mode === 'live' && (
                  <>
                    <button type="button" className="btn-outline" onClick={cc.loadLiveData}>
                      Retry
                    </button>
                    <button
                      type="button"
                      className="btn-cyan"
                      onClick={() => {
                        cc.setMode('mock');
                        cc.setError(null);
                      }}
                    >
                      Use Demo Mode
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => cc.setError(null)}
                  style={{ padding: '4px 7px' }}
                >
                  <X size={12} />
                </button>
              </div>
            </div>
          )}

          {/* Intro Row */}
          <div className="intro-row">
            <div>
              <div className="eyebrow">Operation Sentinel / Response Day 04</div>
              <h2>Operational overview</h2>
              <div className="intro-sub">
                Real-time intelligence. Coordinated response. Every resource counts.
              </div>
            </div>

            <div className="intro-actions">
              <button
                type="button"
                className="btn-outline mono"
                onClick={() =>
                  cc.showToast(
                    `${criticalAlertCount} critical alerts · Monitoring ${cc.sectors.length} sectors under ${cc.threats.filter((t) => t.active).length} active threats`
                  )
                }
              >
                26 DEC 2026 · 24H
              </button>
              <button
                type="button"
                className={showAllPanels ? 'btn-primary' : 'btn-outline'}
                onClick={() => setShowAllPanels((v) => !v)}
                title="Toggle between focused workspace view and full all-panels view"
              >
                {showAllPanels ? 'Focused View' : 'Show All Panels'}
              </button>
              <button
                type="button"
                className="btn-outline"
                disabled={cc.isBusy || cc.isLoading}
                onClick={() => cc.refreshAllocation('manual_reallocation')}
              >
                <RefreshCw size={12} /> Re-run AI Plan
              </button>
              <button
                type="button"
                className="btn-outline"
                disabled={cc.isBusy || cc.isLoading}
                onClick={cc.resetSimulation}
                title="Reset simulation to deterministic initial state"
              >
                <RotateCcw size={12} /> Reset
              </button>
            </div>
          </div>

          {/* Focus Banner (shown when navigating to a specific section) */}
          {activeNav !== 'overview' && activeNavMeta && (
            <div className="focus-banner">
              <span className="focus-banner-text">
                {activeNavMeta.label} · Operation Sentinel ·{' '}
                {cc.mode === 'live' ? 'Live Backend' : 'Interactive Demo'}
              </span>
              <button
                type="button"
                className="btn-outline"
                style={{ padding: '3px 9px', fontSize: 9.5 }}
                onClick={() => handleSelectNav(NAV_ITEMS[0])}
              >
                Close
              </button>
            </div>
          )}

          {/* Loading Skeletons */}
          {cc.isLoading ? (
            <>
              <div className="stats-grid">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="skeleton" style={{ height: 92 }} />
                ))}
              </div>
              <div className="workspace-grid">
                <div className="skeleton" style={{ height: 610 }} />
                <div className="skeleton" style={{ height: 610 }} />
              </div>
            </>
          ) : (
            <>
              {/* Guided Demonstration Mode */}
              {(showAllPanels || activeNav === 'overview') && <GuidedDemoBar cc={cc} />}

              {/* 4 Operational KPI Metric Cards */}
              {(showAllPanels || activeNav === 'overview') && (
                <KpiCards
                  sectors={cc.sectors}
                  depot={cc.depot}
                  currentPlan={cc.currentPlan}
                />
              )}

              {/* Primary Workspace: Interactive Leaflet Map + AI Resource Allocation Panel */}
              {(showAllPanels || ['overview', 'sectors', 'threats', 'ai', 'simulator'].includes(activeNav)) && (
                <div
                  className="workspace-grid"
                  style={
                    !showAllPanels && ['sectors', 'threats', 'simulator'].includes(activeNav)
                      ? { gridTemplateColumns: '1fr' }
                      : !showAllPanels && activeNav === 'ai'
                        ? { gridTemplateColumns: '1fr' }
                        : undefined
                  }
                >
                  {(showAllPanels || activeNav !== 'ai') && (
                    <TacticalMap
                      sectors={cc.sectors}
                      routes={cc.routes}
                      threats={cc.threats}
                      vehicles={cc.vehicles}
                      currentPlan={cc.currentPlan}
                      selectedSectorId={cc.selectedSectorId}
                      onSelectSector={cc.setSelectedSectorId}
                      showThreatOverlay={showThreatOverlay}
                      threatRadiusScale={exclusionRadiusKm}
                    />
                  )}

                  {(showAllPanels || ['overview', 'ai'].includes(activeNav)) && (
                    <AiAllocationPanel
                      currentPlan={cc.currentPlan}
                      previousPlan={cc.previousPlan}
                      selectedSector={selectedSector}
                      isBusy={cc.isBusy}
                      onApprove={cc.approvePlan}
                      onOpenModify={() => setModifyOpen(true)}
                      onOpenReject={() => setRejectOpen(true)}
                      onRegenerate={cc.refreshAllocation}
                    />
                  )}
                </div>
              )}

              {/* Compact Prevention Window Forecast Widget */}
              {(showAllPanels || ['overview', 'forecast'].includes(activeNav)) && (
                <PreventionWindowCard
                  predictions={cc.predictions}
                  horizonHours={cc.horizonHours}
                  selectedSectorId={cc.selectedSectorId}
                  onSelectSector={cc.setSelectedSectorId}
                  onJumpToForecast={() => {
                    setActiveNav('forecast');
                    setShowAllPanels(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}

              {/* Automatic Response 7-Step Sequence */}
              {(showAllPanels || activeNav === 'ai') && (
                <AutoResponseStepper
                  currentPlan={cc.currentPlan}
                  threats={cc.threats}
                  routes={cc.routes}
                  alerts={cc.alerts}
                  lastAutoResponse={cc.lastAutoResponse}
                />
              )}

              {/* Dedicated Resource Shortage Forecast Page */}
              {(showAllPanels || activeNav === 'forecast') && (
                <ResourceForecastPanel
                  predictions={cc.predictions}
                  predictionsLoading={cc.predictionsLoading}
                  horizonHours={cc.horizonHours}
                  onChangeHorizon={cc.setHorizonHours}
                  selectedSectorId={cc.selectedSectorId}
                  onSelectSector={cc.setSelectedSectorId}
                />
              )}

              {/* Operations Grid: Inventory, Fleet, Deliveries */}
              {(showAllPanels || ['inventory', 'fleet', 'ai'].includes(activeNav)) && (
                <div
                  className="bottom-grid"
                  style={
                    !showAllPanels && activeNav === 'inventory'
                      ? { gridTemplateColumns: '1fr' }
                      : !showAllPanels && ['fleet', 'ai'].includes(activeNav)
                        ? { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }
                        : undefined
                  }
                >
                  {(showAllPanels || activeNav === 'inventory') && <InventoryPanel depot={cc.depot} />}
                  {(showAllPanels || activeNav === 'fleet') && (
                    <FleetPanel vehicles={cc.vehicles} routes={cc.routes} />
                  )}
                  {(showAllPanels || ['fleet', 'ai'].includes(activeNav)) && (
                    <ResourceDeliveryPanel
                      currentPlan={cc.currentPlan}
                      onAdvanceDelivery={cc.advanceDelivery}
                      isBusy={cc.isBusy}
                    />
                  )}
                </div>
              )}

              {/* Threat Monitoring & What-If Simulator */}
              {(showAllPanels || ['threats', 'simulator'].includes(activeNav)) && (
                <div
                  className="lower-grid"
                  style={!showAllPanels ? { gridTemplateColumns: '1fr' } : undefined}
                >
                  {(showAllPanels || activeNav === 'threats') && (
                    <ThreatMonitoringPanel
                      threats={cc.threats}
                      routes={cc.routes}
                      alerts={cc.alerts}
                      showThreatOverlay={showThreatOverlay}
                      onToggleThreatOverlay={() => setShowThreatOverlay((v) => !v)}
                      exclusionRadiusKm={radiusDisplayKm}
                      onChangeExclusionRadius={handleRadiusChange}
                      onUpdateThreat={cc.updateThreat}
                      isBusy={cc.isBusy}
                    />
                  )}

                  {(showAllPanels || activeNav === 'simulator') && (
                    <ScenarioSimulatorPanel
                      threats={cc.threats}
                      sectors={cc.sectors}
                      onRunSimulation={cc.runSimulation}
                    />
                  )}
                </div>
              )}

              {/* Recharts Analytics */}
              {(showAllPanels || ['overview', 'inventory'].includes(activeNav)) && (
                <AnalyticsCharts sectors={cc.sectors} currentPlan={cc.currentPlan} />
              )}

              {/* Full 8-Sector Intelligence Matrix */}
              {(showAllPanels || activeNav === 'sectors') && (
                <SectorIntelligencePanel
                  sectors={cc.sectors}
                  routes={cc.routes}
                  selectedSectorId={cc.selectedSectorId}
                  onSelectSector={cc.setSelectedSectorId}
                />
              )}

              {/* Crisis Event Timeline & Audit Trail */}
              {(showAllPanels || activeNav === 'history') && (
                <DecisionHistoryPanel history={cc.history} alerts={cc.alerts} />
              )}
            </>
          )}

          <footer className="app-footer">
            <span>
              <span
                className={`dot ${cc.error ? 'red' : cc.mode === 'live' && cc.wsStatus === 'connected' ? 'green' : 'amber'}`}
                style={{ width: 6, height: 6, marginRight: 6 }}
              />
              {cc.error
                ? 'BACKEND DISCONNECTED'
                : cc.mode === 'live'
                  ? `LIVE API · WS ${cc.wsStatus.toUpperCase()}`
                  : 'SIMULATED DEMO MODE'}{' '}
              | DECISION-SUPPORT PLATFORM ONLY
            </span>
            <span>
              {cc.mode === 'live' ? 'CONNECTED TO FASTAPI' : 'SIMULATED OPERATIONAL DATA'} |
              AAPADVYUH COMMAND PROTOCOL / v2.5
            </span>
          </footer>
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
            mode === 'live' ? `Switching to Live Backend (${apiBaseUrl})` : 'Switched to Demo Simulation mode'
          );
        }}
      />

      <ProjectGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
      />
    </div>
  );
}
