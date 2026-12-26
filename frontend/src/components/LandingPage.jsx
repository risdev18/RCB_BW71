import { useState } from 'react';
import { ArrowRight, Droplets, HeartPulse, Play, ShieldCheck, Zap } from 'lucide-react';
import aapadvyuhLogo from '../assets/aapadvyuh-logo.png';
import { soundEngine } from '../utils/soundEngine';

export function LandingPage({ onLaunchCommandCenter, onRunExample }) {
  const [exampleRunning, setExampleRunning] = useState(false);
  const [exampleResult, setExampleResult] = useState(null);

  const handleStartRescue = () => {
    soundEngine.startMissionAudio();
    soundEngine.playDispatch();
    onLaunchCommandCenter();
  };

  const handleTryExample = async () => {
    soundEngine.playClick();
    setExampleRunning(true);
    if (onRunExample) {
      const res = await onRunExample();
      setExampleResult(res);
    }
    setExampleRunning(false);
  };

  const topAlloc = exampleResult?.after?.allocations?.slice(0, 3) || [];

  return (
    <div
      className="landing-page"
      style={{
        minHeight: '100vh',
        background: '#F5F4EE',
        color: '#112D1E',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Forest Green Header */}
      <header style={{ background: '#112D1E', borderBottom: '1px solid #254D38', padding: '14px 28px' }}>
        <div style={{ maxWidth: 1240, width: '100%', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <img src={aapadvyuhLogo} alt="AAPADVYUH" style={{ height: 34, width: 'auto', objectFit: 'contain' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button type="button" className="btn-primary glow-cta" style={{ padding: '10px 20px', fontSize: 13.5 }} onClick={handleStartRescue}>
              Start Rescue <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </header>

      {/* Hero: Off-white / Creamish + Forest Green + Emerald */}
      <main style={{ maxWidth: 1240, width: '100%', margin: '0 auto', padding: '44px 28px 28px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 36, alignItems: 'center' }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '5px 12px', borderRadius: 999, background: 'rgba(22,163,74,0.12)', border: '1px solid rgba(22,163,74,0.35)', color: '#15803D', fontSize: 11, fontWeight: 700, marginBottom: 16 }}>
            <ShieldCheck size={14} /> AI CRISIS RESOURCE COORDINATOR · SIMULATED
          </div>

          <h1 style={{ fontSize: 'clamp(34px, 4.4vw, 52px)', lineHeight: 1.08, fontWeight: 800, color: '#112D1E', marginBottom: 14 }}>
            WHEN DISASTER STRIKES, <span style={{ color: '#16A34A' }}>EVERY RESOURCE MATTERS.</span>
          </h1>

          <p style={{ fontSize: 16, color: '#4B5D52', lineHeight: 1.6, maxWidth: 540, marginBottom: 24 }}>
            AI helps rescue teams send the right medicine, clean water, and electricity to isolated villages—under real road, truck, and fuel limits.
          </p>

          <button
            type="button"
            className="btn-primary glow-cta"
            style={{ padding: '14px 28px', fontSize: 15.5, borderRadius: 8, marginBottom: 24 }}
            onClick={handleStartRescue}
          >
            Start Rescue <ArrowRight size={18} />
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
            <div style={{ background: '#FFFFFF', border: '1px solid #DCD9CC', borderRadius: 10, padding: 12 }}>
              <HeartPulse size={18} color="#16A34A" style={{ marginBottom: 4 }} />
              <div style={{ fontWeight: 700, fontSize: 13 }}>Medicine</div>
              <div style={{ fontSize: 11.5, color: '#4B5D52' }}>Supply allocation</div>
            </div>
            <div style={{ background: '#FFFFFF', border: '1px solid #DCD9CC', borderRadius: 10, padding: 12 }}>
              <Droplets size={18} color="#16A34A" style={{ marginBottom: 4 }} />
              <div style={{ fontWeight: 700, fontSize: 13 }}>Water</div>
              <div style={{ fontSize: 11.5, color: '#4B5D52' }}>Clean drinking water</div>
            </div>
            <div style={{ background: '#FFFFFF', border: '1px solid #DCD9CC', borderRadius: 10, padding: 12 }}>
              <Zap size={18} color="#D97706" style={{ marginBottom: 4 }} />
              <div style={{ fontWeight: 700, fontSize: 13 }}>Power</div>
              <div style={{ fontSize: 11.5, color: '#4B5D52' }}>Emergency electricity</div>
            </div>
          </div>
        </div>

        {/* Deep Forest Green Interactive Map & Real Example Card */}
        <div style={{ background: '#112D1E', color: '#F5F4EE', border: '1px solid #254D38', borderRadius: 14, padding: 20, boxShadow: '0 20px 44px rgba(17,45,30,0.22)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span className="mono" style={{ fontSize: 10.5, color: '#86EFAC' }}>MONITOR EVERY SURVIVOR ZONE (SIMULATED)</span>
            <span className="pill" style={{ background: 'rgba(34,197,94,0.2)', color: '#86EFAC', borderColor: 'rgba(34,197,94,0.45)' }}>RAIGAD DISTRICT</span>
          </div>

          <div style={{ position: 'relative', background: '#0A1C12', borderRadius: 10, border: '1px solid #254D38', height: 220, overflow: 'hidden', marginBottom: 14 }}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
              <circle cx="72" cy="48" r="15" fill="rgba(220,38,38,0.2)" stroke="#EF4444" strokeWidth="0.8" strokeDasharray="2 1.5" />
              {[
                { x: 60, y: 24, c: '#EF4444' },
                { x: 84, y: 44, c: '#EF4444' },
                { x: 78, y: 68, c: '#F59E0B' },
                { x: 34, y: 28, c: '#EF4444' },
                { x: 14, y: 62, c: '#F59E0B' },
                { x: 42, y: 84, c: '#F59E0B' },
                { x: 22, y: 22, c: '#EF4444' },
                { x: 66, y: 80, c: '#22C55E' },
              ].map((pt, i) => (
                <g key={i}>
                  <line x1="50" y1="52" x2={pt.x} y2={pt.y} stroke={i === 1 ? '#EF4444' : '#22C55E'} strokeWidth="0.7" strokeDasharray={i === 1 ? '1.5 1.5' : 'none'} opacity="0.8" />
                  <circle cx={pt.x} cy={pt.y} r="2.6" fill={pt.c} stroke="#FFFFFF" strokeWidth="0.5" />
                </g>
              ))}
              <rect x="47.5" y="49.5" width="5" height="5" rx="1" fill="#22C55E" stroke="#FFFFFF" strokeWidth="0.6" />
            </svg>
          </div>

          <button type="button" className="btn-primary glow-cta" style={{ width: '100%', padding: '11px 14px' }} disabled={exampleRunning} onClick={handleTryExample}>
            <Play size={14} /> {exampleRunning ? 'Running real AI engine...' : 'Run Live AI Example'}
          </button>

          {exampleResult && (
            <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: '#193D2A', border: '1px solid #254D38', fontSize: 12, color: '#F5F4EE' }}>
              <div style={{ fontWeight: 700, color: '#86EFAC', marginBottom: 4 }}>
                Real Engine Output ({exampleResult.after?.metrics?.overall_fulfillment_pct}% needs met):
              </div>
              {topAlloc.map((a) => (
                <div key={a.id} style={{ fontSize: 11.5, marginTop: 2 }}>
                  • Send <strong>{a.amount} {a.resource}</strong> to <strong>{a.sector_name}</strong> ({a.vehicle_id})
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Bottom Forest Green Banner */}
      <footer style={{ marginTop: 'auto', background: '#112D1E', color: '#F5F4EE', padding: '24px 28px', textAlign: 'center', borderTop: '1px solid #254D38' }}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>
          TECHNOLOGY THAT PUTS <span style={{ color: '#22C55E' }}>SURVIVAL FIRST.</span>
        </div>
        <button type="button" className="btn-primary glow-cta" style={{ padding: '11px 22px' }} onClick={handleStartRescue}>
          Enter Command Centre <ArrowRight size={15} />
        </button>
      </footer>
    </div>
  );
}
