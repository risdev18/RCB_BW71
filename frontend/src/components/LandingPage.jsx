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
import aapadvyuhLogo from '../assets/aapadvyuh-logo.png';
import { soundEngine } from '../utils/soundEngine';

export function LandingPage({ onLaunchCommandCenter, onRunExample }) {
  const [scenario, setScenario] = useState('normal'); // 'normal' | 'medical' | 'route'
  const [exampleRunning, setExampleRunning] = useState(false);
  const [exampleResult, setExampleResult] = useState(null);

  const handleStartRescue = () => {
    soundEngine.startMissionAudio();
    soundEngine.playDispatch();
    onLaunchCommandCenter();
  };

  const handleRunSimulator = async () => {
    soundEngine.playClick();
    setExampleRunning(true);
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
    setExampleRunning(false);
  };

  const topAlloc = exampleResult?.after?.allocations?.slice(0, 3) || [];

  return (
    <div style={{ minHeight: '100vh', background: '#EAE8DD', color: '#0D2618', fontFamily: 'var(--font-sans)' }}>
      {/* 1. Creamish Top Navbar */}
      <header style={{ position: 'sticky', top: 0, zIndex: 40, background: 'rgba(234, 232, 221, 0.96)', backdropFilter: 'blur(8px)', borderBottom: '1px solid #D5D2C3' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '12px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ background: '#0D2618', padding: '5px 12px', borderRadius: 8, display: 'inline-flex', alignItems: 'center' }}>
            <img src={aapadvyuhLogo} alt="AAPADVYUH" style={{ height: 28, width: 'auto', objectFit: 'contain' }} />
          </div>

          <nav style={{ display: 'flex', alignItems: 'center', gap: 24, fontSize: 13.5, fontWeight: 600, color: '#0D2618' }}>
            <a href="#top" style={{ color: '#0D2618', textDecoration: 'none', borderBottom: '2px solid #26B864', paddingBottom: 3 }}>Overview</a>
            <a href="#how-it-works" style={{ color: '#43574A', textDecoration: 'none' }}>How It Works</a>
            <a href="#interactive-sim" style={{ color: '#43574A', textDecoration: 'none' }}>Simulation</a>
            <a href="#why-matters" style={{ color: '#43574A', textDecoration: 'none' }}>About</a>
          </nav>

          <button
            type="button"
            onClick={handleStartRescue}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 999, background: '#F3F1E8', border: '1px solid #BEB9A6', color: '#0D2618', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
          >
            <span style={{ width: 8, height: 8, borderRadius: 999, background: '#26B864' }} />
            Live
          </button>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section id="top" style={{ maxWidth: 1200, margin: '0 auto', padding: '44px 24px 36px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 36, alignItems: 'center' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(34px, 4.4vw, 52px)', lineHeight: 1.05, fontWeight: 800, color: '#0D2618', marginBottom: 16 }}>
            WHEN DISASTER STRIKES, <span style={{ color: '#26B864' }}>EVERY RESOURCE</span> MATTERS.
          </h1>
          <p style={{ fontSize: 15.5, color: '#43574A', lineHeight: 1.6, maxWidth: 500, marginBottom: 24 }}>
            An AI-powered crisis management system that intelligently distributes limited medical supplies, water and electricity across isolated survivor zones.
          </p>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 24 }}>
            <button
              type="button"
              onClick={handleStartRescue}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 22px', borderRadius: 8, background: '#133422', color: '#F3F1E8', border: 'none', fontWeight: 700, fontSize: 13.5, cursor: 'pointer' }}
            >
              <Play size={14} fill="#F3F1E8" /> LAUNCH SIMULATION <ArrowRight size={15} />
            </button>
            <a
              href="#how-it-works"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 20px', borderRadius: 8, background: '#F3F1E8', color: '#0D2618', border: '1px solid #BEB9A6', fontWeight: 600, fontSize: 13.5, textDecoration: 'none' }}
            >
              Explore How It Works <ArrowDown size={14} />
            </a>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
            {[
              { icon: HeartPulse, color: '#1E9B52', title: 'Medical', sub: 'Supply Allocation' },
              { icon: Droplets, color: '#1E9B52', title: 'Water', sub: 'Supply Allocation' },
              { icon: Zap, color: '#D97706', title: 'Power', sub: 'Supply Allocation' },
            ].map((c) => {
              const Icon = c.icon;
              return (
                <div key={c.title} style={{ background: '#F3F1E8', border: '1px solid #D5D2C3', borderRadius: 10, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Icon size={20} color={c.color} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13, color: '#0D2618' }}>{c.title}</div>
                    <div style={{ fontSize: 11, color: '#43574A' }}>{c.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Curved Rescue Illustration Panel (SVG) */}
        <div style={{ position: 'relative', borderRadius: '180px 24px 24px 24px', overflow: 'hidden', background: 'linear-gradient(135deg, #CFCBB8 0%, #5B6B58 55%, #183E29 100%)', border: '1px solid #BEB9A6', height: 340, boxShadow: '0 20px 44px rgba(13,38,24,0.16)' }}>
          <svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height: '100%' }}>
            <defs>
              <linearGradient id="skyMist" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#EAE8DD" stopOpacity="0.92" />
                <stop offset="60%" stopColor="#8B9985" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#0D2618" stopOpacity="0.88" />
              </linearGradient>
            </defs>
            <rect width="400" height="280" fill="url(#skyMist)" />
            {/* Distant hills */}
            <path d="M0 210 Q90 165 180 195 T400 175 L400 280 L0 280 Z" fill="#2A4434" opacity="0.55" />
            <path d="M0 235 Q130 205 260 225 T400 215 L400 280 L0 280 Z" fill="#133422" opacity="0.85" />
            {/* Rescue Helicopter */}
            <g transform="translate(240, 52)">
              <line x1="-22" y1="0" x2="62" y2="0" stroke="#0D2618" strokeWidth="3" />
              <ellipse cx="20" cy="14" rx="26" ry="11" fill="#183E29" stroke="#F3F1E8" strokeWidth="1" />
              <path d="M44 12 L74 8 L78 16 L46 18 Z" fill="#183E29" />
              <circle cx="76" cy="10" r="6" fill="none" stroke="#0D2618" strokeWidth="1.5" />
              <line x1="8" y1="26" x2="34" y2="26" stroke="#0D2618" strokeWidth="2.2" />
            </g>
            {/* Rescue Responder */}
            <g transform="translate(155, 118)">
              <circle cx="24" cy="16" r="11" fill="#3B423D" />
              <path d="M6 34 Q24 26 42 34 L48 92 L0 92 Z" fill="#D95D24" />
              <rect x="11" y="38" width="26" height="36" rx="4" fill="#133422" />
              <rect x="20" y="48" width="8" height="8" fill="#F3F1E8" />
              <line x1="24" y1="49" x2="24" y2="55" stroke="#DC2626" strokeWidth="2" />
              <line x1="21" y1="52" x2="27" y2="52" stroke="#DC2626" strokeWidth="2" />
            </g>
          </svg>
        </div>
      </section>

      {/* 3. Problem Statement */}
      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '18px 24px 36px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 28, alignItems: 'center' }}>
        <div style={{ background: '#183E29', borderRadius: 12, padding: 20, color: '#F3F1E8', display: 'flex', alignItems: 'center', gap: 16 }}>
          <Truck size={42} color="#34D378" />
          <div>
            <div className="mono" style={{ fontSize: 10, color: '#86EFAC' }}>DISASTER LOGISTICS CHALLENGE</div>
            <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>3+ isolated zones competing for limited medicine, water &amp; power.</div>
          </div>
        </div>
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, marginBottom: 8 }}>
            ONE DISASTER. MULTIPLE SURVIVOR ZONES. LIMITED RESOURCES.
          </h2>
          <p style={{ fontSize: 14, color: '#43574A', margin: 0, lineHeight: 1.55 }}>
            Imagine a disaster has isolated three survivor zones. Each zone needs water, medicine and electricity, but the available supplies are limited. Our AI helps determine where each resource should go first.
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
              { name: 'ZONE A · Mahad Old Town', badge: 'Critical', color: '#EF4444', desc: '16,000 people · Urgent medical & water deficit' },
              { name: 'ZONE B · Roha Lowlands', badge: 'High', color: '#F59E0B', desc: '18,200 people · High water & power demand' },
              { name: 'ZONE C · Pali Suburb', badge: 'Moderate', color: '#34D378', desc: '6,500 people · Stable reserve levels' },
            ].map((z) => (
              <div key={z.name} style={{ padding: '10px 12px', borderRadius: 8, background: '#183E29', border: '1px solid #27573C', marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>{z.name}</span>
                  <span className="pill" style={{ background: z.color, color: '#FFFFFF', border: 'none' }}>{z.badge}</span>
                </div>
                <div style={{ fontSize: 11.5, color: '#C5D4CA', marginTop: 4 }}>{z.desc}</div>
              </div>
            ))}
          </div>

          <div style={{ position: 'relative', background: '#07170E', borderRadius: 12, border: '1px solid #27573C', height: 240, padding: 14 }}>
            <span className="pill" style={{ position: 'absolute', top: 12, right: 12, background: '#183E29', color: '#86EFAC', borderColor: '#34D378' }}>
              DEMO SIMULATION
            </span>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
              <circle cx="55" cy="30" r="10" fill="rgba(239,68,68,0.2)" stroke="#EF4444" strokeWidth="0.6" />
              <circle cx="55" cy="30" r="3" fill="#EF4444" stroke="#FFFFFF" strokeWidth="0.6" />
              <text x="61" y="31" fill="#F3F1E8" fontSize="4.2" fontWeight="700">Zone A</text>

              <circle cx="32" cy="58" r="10" fill="rgba(245,158,11,0.2)" stroke="#F59E0B" strokeWidth="0.6" />
              <circle cx="32" cy="58" r="3" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="0.6" />
              <text x="38" y="59" fill="#F3F1E8" fontSize="4.2" fontWeight="700">Zone B</text>

              <circle cx="72" cy="68" r="10" fill="rgba(52,211,120,0.2)" stroke="#34D378" strokeWidth="0.6" />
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
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.num} style={{ background: '#F3F1E8', border: '1px solid #D5D2C3', borderRadius: 12, padding: 18, textAlign: 'center' }}>
                <div style={{ width: 42, height: 42, borderRadius: 999, background: '#133422', color: '#34D378', display: 'grid', placeItems: 'center', margin: '0 auto 10px' }}>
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, background: '#183E29', padding: 12, borderRadius: 10, border: '1px solid #27573C' }}>
              {[
                { id: 'normal', label: 'Normal Crisis' },
                { id: 'medical', label: 'Medical Emergency' },
                { id: 'route', label: 'Route Disruption' },
              ].map((opt) => (
                <label key={opt.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                  <input type="radio" name="simScenario" checked={scenario === opt.id} onChange={() => setScenario(opt.id)} style={{ accentColor: '#34D378' }} />
                  {opt.label}
                </label>
              ))}
            </div>
            <button
              type="button"
              onClick={handleRunSimulator}
              disabled={exampleRunning}
              style={{ padding: '12px 18px', borderRadius: 999, background: '#34D378', color: '#0D2618', border: 'none', fontWeight: 800, fontSize: 13.5, cursor: 'pointer' }}
            >
              {exampleRunning ? 'RUNNING AI ENGINE...' : 'RUN AI ALLOCATION →'}
            </button>
          </div>

          <div style={{ background: '#183E29', border: '1px solid #27573C', borderRadius: 12, padding: 14 }}>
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
          ].map((w) => {
            const Icon = w.icon;
            return (
              <div key={w.title} style={{ background: '#F3F1E8', border: '1px solid #D5D2C3', borderRadius: 12, padding: 16 }}>
                <Icon size={20} color="#1E9B52" style={{ marginBottom: 8 }} />
                <div style={{ fontWeight: 700, fontSize: 14, color: '#0D2618' }}>{w.title}</div>
                <div style={{ fontSize: 12, color: '#43574A', marginTop: 4 }}>{w.desc}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. Dark Pine Footer CTA */}
      <footer style={{ background: '#0D2618', color: '#F3F1E8', padding: '44px 24px 24px', textAlign: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, color: '#FFFFFF', marginBottom: 8 }}>
          TECHNOLOGY THAT PUTS <span style={{ color: '#34D378' }}>SURVIVAL FIRST.</span>
        </h2>
        <p style={{ color: '#C5D4CA', fontSize: 14, marginBottom: 20 }}>
          Smarter decisions. Better resource distribution. Stronger disaster response.
        </p>
        <button
          type="button"
          onClick={handleStartRescue}
          style={{ padding: '13px 28px', borderRadius: 999, background: '#34D378', color: '#0D2618', border: 'none', fontWeight: 800, fontSize: 14, cursor: 'pointer', marginBottom: 28 }}
        >
          ENTER COMMAND CENTRE →
        </button>

        <div style={{ maxWidth: 1200, margin: '0 auto', paddingTop: 16, borderTop: '1px solid #27573C', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, fontSize: 12, color: '#9BB0A3' }}>
          <img src={aapadvyuhLogo} alt="AAPADVYUH" style={{ height: 24, width: 'auto' }} />
          <span>Built for a world where every resource matters · Simulated decision-support platform.</span>
        </div>
      </footer>
    </div>
  );
}
