import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Presentation, RotateCcw } from 'lucide-react';

// 60-second reliable guided demo from fresh reset:
// crisis -> AI plan -> approve -> road gets blocked -> AI re-plans -> comparison
const DEMO_STEPS = [
  { title: '1. See the Crisis', desc: 'Resetting to fresh Raigad District disaster data (8 simulated villages).', page: 'overview' },
  { title: '2. AI Makes a Plan', desc: 'Asking AI to create a fair, safe delivery plan for urgent villages.', page: 'plan' },
  { title: '3. Human Approves Plan', desc: 'Commander approves the plan so trucks can start delivering.', page: 'plan' },
  { title: '4. Road Gets Blocked!', desc: 'Flood zone grows and blocks the road to Village 2 - Roha Lowlands.', page: 'overview' },
  { title: '5. AI Re-Plans Automatically', desc: 'AI detects the blocked road and creates a new safe plan (waiting for approval).', page: 'plan' },
  { title: '6. AI vs First-Come Comparison', desc: 'Reviewing how many more people and urgent villages the AI plan reaches.', page: 'plan' },
];

export function GuidedDemoBar({ cc, onNavigate }) {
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
      } else if (idx === 1) {
        await cc.refreshAllocation('guided_demo_initial');
      } else if (idx === 2) {
        if (cc.currentPlan?.status === 'pending_approval' && cc.currentPlan.allocations.length > 0) {
          await cc.approvePlan(cc.currentPlan.id, '60s Guided Demo Approval');
        }
      } else if (idx === 3) {
        await cc.updateThreat({
          threat_id: 'T01',
          center: { x: 7.0, y: 1.5 },
          radius_km: 3.5,
          severity: 0.92,
          active: true,
        });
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
    }, 8500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, paused, stepIdx]);

  const handleStart = () => {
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
    <div className="demo-bar" aria-label="60-Second Guided Demo">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span className="pill" style={{ background: '#2563EB', color: '#FFFFFF', border: 'none', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Presentation size={12} />
          60-SEC GUIDED DEMO (SIMULATED)
        </span>
        {active ? (
          <span style={{ fontSize: 12.5, color: '#F8FAFC' }}>
            <strong>{current.title}:</strong> {current.desc}
          </span>
        ) : (
          <span style={{ fontSize: 12, color: '#CBD5E1' }}>
            Watch the full story: Crisis → AI Plan → Approve → Road Blocked → AI Re-Plans → Comparison.
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        {!active ? (
          <button type="button" className="btn-primary" style={{ padding: '7px 14px', fontSize: 12 }} onClick={handleStart}>
            <Play size={13} /> Start 60s Demo
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn-primary"
              style={{ padding: '6px 12px', fontSize: 12 }}
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? <Play size={12} /> : <Pause size={12} />}
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              className="btn-outline"
              style={{ padding: '6px 12px', fontSize: 12 }}
              onClick={handleReset}
            >
              <RotateCcw size={12} /> Reset
            </button>
          </>
        )}
      </div>
    </div>
  );
}
