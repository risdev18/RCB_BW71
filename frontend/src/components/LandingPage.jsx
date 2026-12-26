import { useState } from 'react';
import { ArrowRight, Play, ShieldCheck } from 'lucide-react';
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
        background: 'radial-gradient(circle at 75% 25%, #162442 0%, #0B1220 62%)',
        color: '#F8FAFC',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top Bar */}
      <header style={{ padding: '16px 28px', borderBottom: '1px solid #1E293B', display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: 1240, width: '100%', margin: '0 auto' }}>
        <img src={aapadvyuhLogo} alt="AAPADVYUH" style={{ height: 36, width: 'auto', objectFit: 'contain' }} />
        <button type="button" className="btn-primary glow-cta" style={{ padding: '10px 20px', fontSize: 13.5 }} onClick={handleStartRescue}>
          Start Rescue <ArrowRight size={15} />
        </button>
      </header>

      {/* Hero: One Headline, One Example, One Start Rescue Button */}
      <main style={{ maxWidth: 1240, width: '100%', margin: 'auto', padding: '44px 28px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 40, alignItems: 'center' }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '5px 12px', borderRadius: 999, background: 'rgba(59,130,246,0.16)', border: '1px solid rgba(59,130,246,0.4)', color: '#93C5FD', fontSize: 11, fontWeight: 600, marginBottom: 18 }}>
            <ShieldCheck size={14} /> RESCUE MISSION CONTROL · SIMULATED DATA
          </div>

          <h1 style={{ fontSize: 'clamp(34px, 4.5vw, 54px)', lineHeight: 1.08, fontWeight: 800, color: '#FFFFFF', marginBottom: 16 }}>
            Helping People When Disasters Happen.
          </h1>

          <p style={{ fontSize: 16.5, color: '#CBD5E1', lineHeight: 1.6, maxWidth: 540, marginBottom: 28 }}>
            AI helps rescue teams send the right medicine, clean water, and electricity to the right villages at the right time—while humans stay in control.
          </p>

          <button
            type="button"
            className="btn-primary glow-cta"
            style={{ padding: '15px 30px', fontSize: 16, borderRadius: 8 }}
            onClick={handleStartRescue}
          >
            Start Rescue <ArrowRight size={18} />
          </button>
        </div>

        {/* Animated Map Background + Real Interactive Example */}
        <div style={{ background: '#152036', border: '1px solid #26354D', borderRadius: 14, padding: 20, boxShadow: '0 20px 50px rgba(0,0,0,0.45)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span className="mono" style={{ fontSize: 10.5, color: '#93C5FD' }}>LIVE EXAMPLE · RAIGAD DISTRICT (SIMULATED)</span>
            <span className="pill" style={{ background: 'rgba(239,68,68,0.18)', color: '#FCA5A5', borderColor: 'rgba(239,68,68,0.4)' }}>8 VILLAGES</span>
          </div>

          <div style={{ position: 'relative', background: '#0B1220', borderRadius: 10, border: '1px solid #24334D', height: 220, overflow: 'hidden', marginBottom: 14 }}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
              <circle cx="72" cy="48" r="15" fill="rgba(239,68,68,0.18)" stroke="#EF4444" strokeWidth="0.8" strokeDasharray="2 1.5" />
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
                  <line x1="50" y1="52" x2={pt.x} y2={pt.y} stroke={i === 1 ? '#EF4444' : '#3B82F6'} strokeWidth="0.7" strokeDasharray={i === 1 ? '1.5 1.5' : 'none'} opacity="0.75" />
                  <circle cx={pt.x} cy={pt.y} r="2.6" fill={pt.c} stroke="#FFFFFF" strokeWidth="0.5" />
                </g>
              ))}
              <rect x="47.5" y="49.5" width="5" height="5" rx="1" fill="#3B82F6" stroke="#FFFFFF" strokeWidth="0.6" />
            </svg>
          </div>

          <button type="button" className="btn-outline" style={{ width: '100%', padding: '10px 14px' }} disabled={exampleRunning} onClick={handleTryExample}>
            <Play size={14} /> {exampleRunning ? 'Running real AI engine...' : 'Run Live AI Example'}
          </button>

          {exampleResult && (
            <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: '#0B1220', border: '1px solid #24334D', fontSize: 12, color: '#E2E8F0' }}>
              <div style={{ fontWeight: 700, color: '#93C5FD', marginBottom: 4 }}>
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
    </div>
  );
}
