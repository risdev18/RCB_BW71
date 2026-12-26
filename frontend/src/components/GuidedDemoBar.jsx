import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Presentation, RotateCcw, SkipForward } from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';

const DEMO_STEPS = [
  { title: '1. Crisis Alert', desc: 'Resetting to fresh Raigad District disaster data (8 simulated villages).', page: 'overview' },
  { title: '2. AI Makes Plan', desc: 'AI checks villages, roads, and supplies to build a fair plan.', page: 'plan' },
  { title: '3. Approve & Dispatch', desc: 'Human officer approves the plan and trucks leave the depot.', page: 'plan' },
  { title: '4. Road Gets Blocked!', desc: 'Flood zone expands and blocks the road to Village 2 - Roha!', page: 'overview' },
  { title: '5. AI Re-Plans', desc: 'AI immediately finds a new safe plan (waiting for human approval).', page: 'plan' },
  { title: '6. Approve & Deliver', desc: 'Approve new plan, trucks deliver supplies, and compare AI vs First-Come.', page: 'plan' },
];

export function GuidedDemoBar({ cc, onNavigate, onTriggerRoadFlash }) {
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const runningRef = useRef(false);

  const runStep = async (idx) => {
    if (runningRef.current) return;
    runningRef.current = true;
    const step = DEMO_STEPS[idx];
    try {
      if (onNavigate) onNavigate(step.page);

      if (idx === 0) {
        await cc.resetSimulation();
        soundEngine.playClick();
      } else if (idx === 1) {
        await cc.refreshAllocation('guided_demo_initial');
        soundEngine.playDispatch();
      } else if (idx === 2) {
        if (cc.currentPlan?.status === 'pending_approval' && cc.currentPlan.allocations.length > 0) {
          const approved = await cc.approvePlan(cc.currentPlan.id, '60s Guided Demo Approval');
          if (approved) await cc.dispatchAll(approved.id);
        }
      } else if (idx === 3) {
        if (onTriggerRoadFlash) onTriggerRoadFlash();
        soundEngine.playAlertSiren();
        await cc.updateThreat({
          threat_id: 'T01',
          center: { x: 7.0, y: 1.5 },
          radius_km: 3.5,
          severity: 0.92,
          active: true,
        });
      } else if (idx === 5) {
        if (cc.currentPlan?.status === 'pending_approval' && cc.currentPlan.allocations.length > 0) {
          const approved = await cc.approvePlan(cc.currentPlan.id, '60s Demo Re-plan Approval');
          if (approved) await cc.deliverAll(approved.id);
        }
      }
    } finally {
      runningRef.current = false;
    }
  };

  useEffect(() => {
    if (!active || paused) return;
    runStep(stepIdx);
    const timer = window.setTimeout(() => {
      if (stepIdx < DEMO_STEPS.length - 1) {
        setStepIdx((i) => i + 1);
      } else {
        setPaused(true);
      }
    }, 9000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, paused, stepIdx]);

  const handleStart = () => {
    soundEngine.startMissionAudio();
    setStepIdx(0);
    setPaused(false);
    setActive(true);
  };

  const handleSkip = () => {
    if (stepIdx < DEMO_STEPS.length - 1) {
      setStepIdx((i) => i + 1);
    }
  };

  const handleReset = async () => {
    setActive(false);
    setPaused(false);
    setStepIdx(0);
    await cc.resetSimulation();
  };

  const current = DEMO_STEPS[stepIdx];

  return (
    <div className="demo-bar" aria-label="Play Demo">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span className="pill" style={{ background: '#3B82F6', color: '#FFFFFF', border: 'none', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Presentation size={12} />
          PLAY DEMO (60s · SIMULATED)
        </span>
        {active ? (
          <span style={{ fontSize: 13.5, color: '#F8FAFC', fontWeight: 500 }}>
            <strong>{current.title}:</strong> {current.desc}
          </span>
        ) : (
          <span style={{ fontSize: 12.5, color: '#CBD5E1' }}>
            Watch the full rescue mission: Crisis → AI Plan → Approve → Road Blocked → Re-Plan → Help Arrives.
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        {!active ? (
          <button type="button" className="btn-primary glow-cta" style={{ padding: '8px 16px', fontSize: 12.5 }} onClick={handleStart}>
            <Play size={14} /> Play Demo
          </button>
        ) : (
          <>
            <button type="button" className="btn-primary" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => setPaused((p) => !p)}>
              {paused ? <Play size={12} /> : <Pause size={12} />}
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button type="button" className="btn-outline" style={{ padding: '6px 12px', fontSize: 12 }} disabled={stepIdx >= DEMO_STEPS.length - 1} onClick={handleSkip}>
              <SkipForward size={12} /> Skip
            </button>
            <button type="button" className="btn-outline" style={{ padding: '6px 12px', fontSize: 12 }} onClick={handleReset}>
              <RotateCcw size={12} /> Reset
            </button>
          </>
        )}
      </div>
    </div>
  );
}
