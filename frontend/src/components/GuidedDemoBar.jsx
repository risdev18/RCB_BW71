import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Presentation, RotateCcw } from 'lucide-react';

const DEMO_STEPS = [
  { code: 'A', title: 'Initial Crisis Overview', desc: 'Inspecting 8 sectors, depot reserves, and initial threat perimeters.', targetId: 'section-overview' },
  { code: 'B', title: 'Select Vulnerable Sector (S04)', desc: 'Selecting Old Town Clinic & Shelter (vulnerability 91%, critical medical deficit).', targetId: 'section-sectors' },
  { code: 'C', title: 'Inspect Resource Forecast', desc: 'Reviewing 12h shortage projections and Prevention Window estimates.', targetId: 'section-forecast' },
  { code: 'D', title: 'Expand Coastal Surge Threat (T01)', desc: 'Simulating threat expansion to 3.5 km near Harborview corridor.', targetId: 'section-threats' },
  { code: 'E', title: 'Inspect Affected & Blocked Routes', desc: 'Route R-S02 intersects T01 and is marked blocked by hard constraints.', targetId: 'section-sectors' },
  { code: 'F', title: 'Review Predictive & Operational Alerts', desc: 'Event-driven alerts emitted for route blockage and critical thresholds.', targetId: 'section-threats' },
  { code: 'G', title: 'Automatic Reallocation Plan Generated', desc: 'Coordinator generates a constraint-verified plan excluding blocked routes.', targetId: 'section-ai' },
  { code: 'H', title: 'Compare Old vs. New Plans', desc: 'Inspecting fulfillment delta and rejected constraint logs.', targetId: 'section-ai' },
  { code: 'I', title: 'Inspect Decision Explanation', desc: 'Reviewing urgency, equity, feasibility scores and "Why not another sector?".', targetId: 'section-ai' },
  { code: 'J', title: 'Human Commander Approves Plan', desc: 'Committing depot stock and assigning vehicles via human-in-the-loop approval.', targetId: 'section-ai' },
  { code: 'K', title: 'Advance Delivery Lifecycle', desc: 'Dispatching first allocation: Allocated → In Transit on tactical map.', targetId: 'section-fleet' },
  { code: 'L', title: 'Review Audit & Event Timeline', desc: 'All simulated decisions and alerts recorded chronologically in SQLite audit log.', targetId: 'section-history' },
];

export function GuidedDemoBar({ cc }) {
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const runningStepRef = useRef(false);

  const executeStep = async (idx) => {
    if (runningStepRef.current) return;
    runningStepRef.current = true;
    const step = DEMO_STEPS[idx];
    try {
      const el = document.getElementById(step.targetId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });

      if (step.code === 'B') {
        cc.setSelectedSectorId('S04');
      } else if (step.code === 'C') {
        await cc.fetchPredictions(12);
      } else if (step.code === 'D') {
        await cc.updateThreat({
          threat_id: 'T01',
          center: { x: 7.0, y: 1.5 },
          radius_km: 3.5,
          severity: 0.9,
          active: true,
        });
      } else if (step.code === 'G') {
        if (!cc.currentPlan || cc.currentPlan.status !== 'pending_approval') {
          await cc.refreshAllocation('guided_demo');
        }
      } else if (step.code === 'J') {
        if (cc.currentPlan?.status === 'pending_approval') {
          await cc.approvePlan(cc.currentPlan.id, 'Guided Demo Commander Approval');
        }
      } else if (step.code === 'K') {
        const firstAlloc = cc.currentPlan?.allocations?.[0];
        if (firstAlloc && firstAlloc.delivery_status === 'allocated') {
          await cc.advanceDelivery(firstAlloc.id);
        }
      }
    } finally {
      runningStepRef.current = false;
    }
  };

  useEffect(() => {
    if (!active || paused) return;
    executeStep(stepIdx);
    const timer = window.setTimeout(() => {
      if (stepIdx < DEMO_STEPS.length - 1) {
        setStepIdx((i) => i + 1);
      } else {
        setPaused(true);
      }
    }, 3400);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, paused, stepIdx]);

  const handleStart = async () => {
    await cc.resetSimulation();
    setStepIdx(0);
    setPaused(false);
    setActive(true);
  };

  const handleReset = async () => {
    setActive(false);
    setPaused(false);
    setStepIdx(0);
    await cc.resetSimulation();
  };

  const current = DEMO_STEPS[stepIdx];

  return (
    <div className="demo-bar" aria-label="Guided Demonstration Mode">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span className="pill cyan" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Presentation size={11} />
          GUIDED DEMO (SIMULATED)
        </span>
        {active ? (
          <span style={{ fontSize: 11.5, color: '#e6eff7' }}>
            <strong className="mono" style={{ color: '#67E8F9', marginRight: 6 }}>
              [{current.code}/{DEMO_STEPS.length}]
            </strong>
            <strong>{current.title}:</strong> {current.desc}
          </span>
        ) : (
          <span style={{ fontSize: 11, color: '#9ab0c1' }}>
            Run an automated 12-step walkthrough of prediction, threat response, explanation, and human approval.
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        {!active ? (
          <button type="button" className="btn-cyan" style={{ padding: '5px 11px', fontSize: 10.5 }} onClick={handleStart}>
            <Play size={12} /> Start Demo
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn-cyan"
              style={{ padding: '5px 10px', fontSize: 10.5 }}
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? <Play size={12} /> : <Pause size={12} />}
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              className="btn-outline"
              style={{ padding: '5px 10px', fontSize: 10.5 }}
              onClick={handleReset}
            >
              <RotateCcw size={12} /> Reset Demo
            </button>
          </>
        )}
      </div>
    </div>
  );
}
