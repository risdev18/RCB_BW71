import { useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Droplets,
  HeartPulse,
  Play,
  Radar,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Truck,
  Zap,
} from 'lucide-react';
import { CrisisCoreLogo } from './CrisisCoreLogo';
import heroRescue from '../assets/hero-rescue.png';
import problemRescue from '../assets/problem-rescue.png';
import { soundEngine } from '../utils/soundEngine';

export function LandingPage({ onLaunchCommandCenter, onRunExample, depot }) {
  const [scenario, setScenario] = useState('normal'); // 'normal' | 'medical' | 'route'
  const [exampleRunning, setExampleRunning] = useState(false);
  const [simStage, setSimStage] = useState('');
  const [exampleResult, setExampleResult] = useState(null);

  const handleStartRescue = () => {
    soundEngine.startMissionAudio();
    soundEngine.playDispatch();
    onLaunchCommandCenter();
  };

  const handleRunSimulator = async () => {
    soundEngine.playClick();
    setExampleRunning(true);
    setSimStage('Detecting...');
    await new Promise((r) => setTimeout(r, 180));
    setSimStage('Analyzing...');
    await new Promise((r) => setTimeout(r, 180));
    setSimStage('Allocating...');
    if (onRunExample) {
      const payload =
        scenario === 'route'
          ? {
              name: 'Route Disruption (Demo)',
              threat_updates: [
                { threat_id: 'T01', center: { x: 7.0, y: 1.5 }, radius_km: 3.5, severity: 0.92, active: true },
              ],
            }
          : scenario === 'medical'
            ? {
                name: 'Medical Emergency (Demo)',
                weights: { medical: 0.65, water: 0.15, power: 0.08, equity: 0.07, feasibility: 0.05 },
              }
            : { name: 'Normal Crisis (Demo)', threat_updates: [] };

      const res = await onRunExample(payload);
      setExampleResult(res);
    }
    setSimStage('Done');
    setExampleRunning(false);
  };

  const topAlloc = exampleResult?.after?.allocations?.slice(0, 3) || [];

  return (
    <div style={{ minHeight: '100vh', background: '#F8F3E6', color: '#20251F', fontFamily: 'var(--font-sans)' }}>
      {/* 1. Warm Cream Navbar */}
      <header style={{ position: 'sticky', top: 0, zIndex: 40, background: 'rgba(248, 243, 230, 0.96)', backdropFilter: 'blur(8px)', borderBottom: '1px solid #E3DAC7' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '12px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <CrisisCoreLogo darkBg={false} size={36} />

          <nav style={{ display: 'flex', alignItems: 'center', gap: 26, fontSize: 13.5, fontWeight: 600, color: '#073F2B' }}>
            <a href="#top" className="cc-nav-link" style={{ color: '#073F2B', textDecoration: 'none', borderBottom: '2px solid #075B38', paddingBottom: 3 }}>Overview</a>
            <a href="#how-it-works" className="cc-nav-link" style={{ color: '#62665D', textDecoration: 'none' }}>How It Works</a>
            <a href="#interactive-sim" className="cc-nav-link" style={{ color: '#62665D', textDecoration: 'none' }}>Simulation</a>
            <a href="#why-matters" className="cc-nav-link" style={{ color: '#62665D', textDecoration: 'none' }}>About</a>
          </nav>

          <button
            type="button"
            onClick={handleStartRescue}
            className="cc-cta-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 999, background: '#F3EBDD', border: '1px solid #E3DAC7', color: '#073F2B', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
          >
            <span className="cc-live-dot" style={{ width: 8, height: 8, borderRadius: 999, background: '#16834F' }} />
            Live
          </button>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section id="top" style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 24px 32px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 36, alignItems: 'center' }}>
        <div className="panel cc-hero-fade" style={{ background: 'transparent', border: 'none', boxShadow: 'none', padding: 0 }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(34px, 4.3vw, 50px)', lineHeight: 1.05, fontWeight: 700, color: '#073F2B', marginBottom: 16 }}>
            WHEN DISASTER<br />
            STRIKES,<br />
            <span style={{ color: '#16834F' }}>EVERY RESOURCE</span><br />
            MATTERS.
          </h1>
          <p style={{ fontSize: 15.5, color: '#20251F', lineHeight: 1.6, maxWidth: 490, marginBottom: 24 }}>
            An AI-powered crisis management system that intelligently distributes limited medical supplies, water and electricity across isolated survivor zones.
          </p>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 26 }}>
            <button
              type="button"
              onClick={handleStartRescue}
              className="cc-hero-cta-1 cc-cta-btn"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 24px', borderRadius: 999, background: '#075B38', color: '#F8F3E6', border: 'none', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', boxShadow: '0 6px 18px rgba(7,91,56,0.24)' }}
            >
              <Play size={14} fill="#F8F3E6" /> LAUNCH SIMULATION <ArrowRight size={15} />
            </button>
            <a
              href="#how-it-works"
              className="cc-hero-cta-2 cc-cta-btn"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 22px', borderRadius: 999, background: '#F3EBDD', color: '#073F2B', border: '1px solid #075B38', fontWeight: 600, fontSize: 13.5, textDecoration: 'none' }}
            >
              Explore How It Works <ArrowDown size={14} />
            </a>
          </div>

          {/* Exactly 3 Resource Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 14 }}>
            {[
              { icon: HeartPulse, color: '#075B38', title: 'Medical', sub: 'Supply Allocation' },
              { icon: Droplets, color: '#075B38', title: 'Water', sub: 'Supply Allocation' },
              { icon: Zap, color: '#E6B638', title: 'Power', sub: 'Supply Allocation' },
            ].map((c, idx) => {
              const Icon = c.icon;
              return (
                <div
                  key={c.title}
                  className="stat-card cc-resource-pill"
                  style={{
                    background: '#F3EBDD',
                    border: '1px solid #E3DAC7',
                    borderRadius: 18,
                    padding: '14px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    animationDelay: `${idx * 0.08}s`,
                  }}
                >
                  <Icon size={26} color={c.color} strokeWidth={2.2} style={{ flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: '#073F2B' }}>{c.title}</div>
                    <div style={{ fontSize: 11, color: '#62665D' }}>{c.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Photographic Rescue Hero Panel blended into #F8F3E6 */}
        <div className="cc-hero-float" style={{ position: 'relative', borderRadius: '180px 20px 20px 20px', overflow: 'hidden', height: 370, border: '1px solid #E3DAC7', boxShadow: '0 18px 40px rgba(7,63,43,0.14)' }}>
          <img
            src={heroRescue}
            alt="Rescue responder and helicopter"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(90deg, rgba(248,243,230,0.58) 0%, rgba(248,243,230,0.08) 38%, transparent 100%)',
              pointerEvents: 'none',
            }}
          />
        </div>
      </section>

      {/* 3. Disaster Introduction Section */}
      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '18px 24px 36px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 28, alignItems: 'center' }}>
        <div style={{ borderRadius: 18, overflow: 'hidden', border: '1px solid #E3DAC7', height: 195, boxShadow: '0 8px 24px rgba(7,63,43,0.08)' }}>
          <img
            src={problemRescue}
            alt="Rescue team walking through disaster zone"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>
        <div style={{ background: '#F3EBDD', border: '1px solid #E3DAC7', borderRadius: 18, padding: '20px 24px' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: '#073F2B', marginBottom: 10 }}>
            ONE DISASTER. MULTIPLE SURVIVOR ZONES. LIMITED RESOURCES.
          </h2>
          <p style={{ fontSize: 14, color: '#20251F', margin: '0 0 10px', lineHeight: 1.55 }}>
            Imagine a disaster has isolated three survivor zones. Each zone needs food, water, medicine and electricity, but the available supplies are limited.
          </p>
          <p style={{ fontSize: 14, color: '#20251F', margin: 0, lineHeight: 1.55, fontWeight: 600 }}>
            Our AI helps determine where each resource should go first.
          </p>
        </div>
      </section>

      {/* 4. Dark Pine Band: Monitor Every Survivor Zone */}
      <section style={{ maxWidth: 1200, margin: '0 auto 36px', padding: '0 24px' }}>
        <div style={{ background: '#0D2618', color: '#F3F1E8', borderRadius: 16, padding: 28, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 28, alignItems: 'center' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <Radar size={22} color="#34D378" />
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: '#FFFFFF', margin: 0 }}>MONITOR EVERY SURVIVOR ZONE</h2>
            </div>

            {[
              { name: 'ZONE A · Mahad Old Town', badge: 'Critical', cls: 'cc-badge-critical', color: '#EF4444', desc: '16,000 people · Urgent medical & water deficit' },
              { name: 'ZONE B · Roha Lowlands', badge: 'High', cls: 'cc-badge-high', color: '#F59E0B', desc: '18,200 people · High water & power demand' },
              { name: 'ZONE C · Pali Suburb', badge: 'Moderate', cls: 'cc-badge-moderate', color: '#34D378', desc: '6,500 people · Stable reserve levels' },
            ].map((z, idx) => (
              <div key={z.name} className="cc-hero-fade" style={{ padding: '10px 12px', borderRadius: 8, background: '#183E29', border: '1px solid #27573C', marginBottom: 10, animationDelay: `${idx * 0.1}s` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>{z.name}</span>
                  <span className={`pill ${z.cls}`} style={{ background: z.color, color: '#FFFFFF', border: 'none' }}>{z.badge}</span>
                </div>
                <div style={{ fontSize: 11.5, color: '#C5D4CA', marginTop: 4 }}>{z.desc}</div>
              </div>
            ))}
          </div>

          <div style={{ position: 'relative', background: '#07170E', borderRadius: 12, border: '1px solid #27573C', height: 240, padding: 14 }}>
            <button
              type="button"
              onClick={handleRunSimulator}
              className="pill cc-cta-btn"
              style={{ position: 'absolute', top: 12, right: 12, background: '#183E29', color: '#86EFAC', borderColor: '#34D378', cursor: 'pointer' }}
            >
              DEMO SIMULATION
            </button>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
              <circle className="cc-zone-circle" cx="55" cy="30" r="11" fill="rgba(239,68,68,0.22)" stroke="#EF4444" strokeWidth="0.6" />
              <circle cx="55" cy="30" r="3" fill="#EF4444" stroke="#FFFFFF" strokeWidth="0.6" />
              <text x="61" y="31" fill="#F3F1E8" fontSize="4.2" fontWeight="700">Zone A</text>

              <circle className="cc-zone-circle" cx="32" cy="58" r="10" fill="rgba(245,158,11,0.2)" stroke="#F59E0B" strokeWidth="0.6" style={{ animationDelay: '0.4s' }} />
              <circle cx="32" cy="58" r="3" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="0.6" />
              <text x="38" y="59" fill="#F3F1E8" fontSize="4.2" fontWeight="700">Zone B</text>

              <circle className="cc-zone-circle" cx="72" cy="68" r="9" fill="rgba(52,211,120,0.2)" stroke="#34D378" strokeWidth="0.6" style={{ animationDelay: '0.8s' }} />
              <circle cx="72" cy="68" r="3" fill="#34D378" stroke="#FFFFFF" strokeWidth="0.6" />
              <text x="78" y="69" fill="#F3F1E8" fontSize="4.2" fontWeight="700">Zone C</text>
            </svg>
          </div>
        </div>
      </section>

      {/* 5. Creamish Band: How Our AI Works */}
      <section id="how-it-works" style={{ maxWidth: 1200, margin: '0 auto 36px', padding: '0 24px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, marginBottom: 18 }}>HOW OUR AI WORKS</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
          {[
            { num: '01. DETECT', icon: Radar, desc: 'Identify survivor zones and needs.' },
            { num: '02. ANALYZE', icon: Cpu, desc: 'Evaluate urgency, resources & risks.' },
            { num: '03. ALLOCATE', icon: Truck, desc: 'Plan the best distribution.' },
            { num: '04. ADAPT', icon: RefreshCw, desc: 'Update plans in real-time.' },
          ].map((s, idx) => {
            const Icon = s.icon;
            return (
              <div key={s.num} className="cc-step-card" style={{ background: '#F3F1E8', border: '1px solid #D5D2C3', borderRadius: 12, padding: 18, textAlign: 'center', animationDelay: `${idx * 0.09}s` }}>
                <div className="cc-step-icon" style={{ width: 42, height: 42, borderRadius: 999, background: '#133422', color: '#34D378', display: 'grid', placeItems: 'center', margin: '0 auto 10px' }}>
                  <Icon size={18} />
                </div>
                <div style={{ fontWeight: 800, fontSize: 13.5, color: '#0D2618' }}>{s.num}</div>
                <div style={{ fontSize: 12.5, color: '#43574A', marginTop: 4 }}>{s.desc}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Dark Pine Band 2: Interactive Demo Resource Allocation Simulator */}
      <section id="interactive-sim" style={{ maxWidth: 1200, margin: '0 auto 36px', padding: '0 24px' }}>
        <div style={{ background: '#0D2618', color: '#F3F1E8', borderRadius: 16, padding: 28, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 22, alignItems: 'center' }}>
          <div>
            <span className="pill" style={{ background: '#26B864', color: '#0D2618', border: 'none', marginBottom: 10 }}>INTERACTIVE DEMO</span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: '#FFFFFF', marginBottom: 8 }}>RESOURCE ALLOCATION SIMULATOR</h2>
            <p style={{ fontSize: 13, color: '#C5D4CA', margin: 0 }}>Choose a crisis scenario and see how our real AI allocates resources.</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="micro" style={{ color: '#86EFAC', fontSize: 9.5 }}>AVAILABLE RESOURCES (DEPOT)</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              <div style={{ background: '#183E29', border: '1px solid #27573C', borderRadius: 8, padding: '10px 8px', textAlign: 'center' }}>
                <HeartPulse size={16} color="#34D378" style={{ marginBottom: 4 }} />
                <div className="mono" style={{ fontSize: 16, fontWeight: 700, color: '#FFFFFF' }}>{depot?.available?.medical ?? 115}</div>
                <div style={{ fontSize: 10, color: '#C5D4CA' }}>Medical</div>
              </div>
              <div style={{ background: '#183E29', border: '1px solid #27573C', borderRadius: 8, padding: '10px 8px', textAlign: 'center' }}>
                <Droplets size={16} color="#34D378" style={{ marginBottom: 4 }} />
                <div className="mono" style={{ fontSize: 16, fontWeight: 700, color: '#FFFFFF' }}>{depot?.available?.water ?? 2200}</div>
                <div style={{ fontSize: 10, color: '#C5D4CA' }}>Water (L)</div>
              </div>
              <div style={{ background: '#183E29', border: '1px solid #27573C', borderRadius: 8, padding: '10px 8px', textAlign: 'center' }}>
                <Zap size={16} color="#F59E0B" style={{ marginBottom: 4 }} />
                <div className="mono" style={{ fontSize: 16, fontWeight: 700, color: '#FFFFFF' }}>{depot?.available?.power ?? 410}</div>
                <div style={{ fontSize: 10, color: '#C5D4CA' }}>Power</div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRunSimulator}
              disabled={exampleRunning}
              className="cc-cta-btn"
              style={{ padding: '12px 18px', borderRadius: 999, background: '#34D378', color: '#0D2618', border: 'none', fontWeight: 800, fontSize: 13.5, cursor: 'pointer' }}
            >
              {exampleRunning ? (simStage || 'RUNNING AI ENGINE...') : 'RUN AI ALLOCATION →'}
            </button>
          </div>

          <div key={exampleResult?.after?.id || 'empty'} className="cc-sim-result-in" style={{ background: '#183E29', border: '1px solid #27573C', borderRadius: 12, padding: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 12.5, color: '#86EFAC', marginBottom: 8 }}>
              <CheckCircle2 size={15} /> DEMO PLAN GENERATED
            </div>
            {topAlloc.length > 0 ? (
              topAlloc.map((a) => (
                <div key={a.id} style={{ fontSize: 12, color: '#F3F1E8', padding: '4px 0', borderBottom: '1px solid #27573C' }}>
                  <strong>{a.sector_name}</strong> → {a.amount} {a.resource} ({a.vehicle_id})
                </div>
              ))
            ) : (
              <div style={{ fontSize: 12, color: '#C5D4CA' }}>
                Click <strong>RUN AI ALLOCATION →</strong> to run the real FastAPI engine and inspect the distribution plan.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 7. Creamish Band: Why Our Solution Matters */}
      <section id="why-matters" style={{ maxWidth: 1200, margin: '0 auto 40px', padding: '0 24px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, marginBottom: 16 }}>WHY OUR SOLUTION MATTERS</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          {[
            { icon: ShieldCheck, title: 'Smart Prioritization', desc: 'Focus on the most urgent needs.' },
            { icon: TrendingUp, title: 'Resource Optimization', desc: 'Avoid wastage under tight limits.' },
            { icon: RefreshCw, title: 'Dynamic Planning', desc: 'Adapt automatically to blocked roads.' },
            { icon: Activity, title: 'Explainable Decisions', desc: 'Know why each allocation is made.' },
          ].map((w, idx) => {
            const Icon = w.icon;
            return (
              <div key={w.title} className="cc-why-card" style={{ background: '#F3F1E8', border: '1px solid #D5D2C3', borderRadius: 12, padding: 16, animationDelay: `${idx * 0.08}s` }}>
                <Icon size={20} color="#1E9B52" className="cc-why-icon" style={{ marginBottom: 8 }} />
                <div style={{ fontWeight: 700, fontSize: 14, color: '#0D2618' }}>{w.title}</div>
                <div style={{ fontSize: 12, color: '#43574A', marginTop: 4 }}>{w.desc}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. Dark Pine Footer CTA */}
      <footer style={{ background: '#0D2618', color: '#F3F1E8', padding: '44px 24px 24px', textAlign: 'center' }}>
        <h2 className="cc-hero-fade" style={{ fontFamily: 'var(--font-display)', fontSize: 26, color: '#FFFFFF', marginBottom: 8 }}>
          TECHNOLOGY THAT PUTS <span style={{ color: '#34D378' }}>SURVIVAL FIRST.</span>
        </h2>
        <p style={{ color: '#C5D4CA', fontSize: 14, marginBottom: 20 }}>
          Smarter decisions. Better resource distribution. Stronger disaster response.
        </p>
        <button
          type="button"
          onClick={handleStartRescue}
          className="cc-cta-btn"
          style={{ padding: '13px 28px', borderRadius: 999, background: '#34D378', color: '#0D2618', border: 'none', fontWeight: 800, fontSize: 14, cursor: 'pointer', marginBottom: 28 }}
        >
          ENTER COMMAND CENTRE →
        </button>

        <div style={{ maxWidth: 1200, margin: '0 auto', paddingTop: 16, borderTop: '1px solid #27573C', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, fontSize: 12, color: '#9BB0A3' }}>
          <CrisisCoreLogo darkBg={true} size={28} />
          <span>Built for a world where every resource matters · Simulated decision-support platform.</span>
        </div>
      </footer>
    </div>
  );
}
