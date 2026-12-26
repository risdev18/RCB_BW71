import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Cpu,
  Route as RouteIcon,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react';
import aapadvyuhLogo from '../assets/aapadvyuh-logo.png';

const PREVIEW_SECTORS = [
  { id: 'S01', name: 'Northgate Medical', x: 60, y: 24, status: 'critical', med: '30%', water: '47%', power: '46%' },
  { id: 'S02', name: 'Harborview Lowlands', x: 84, y: 44, status: 'critical', med: '40%', water: '19%', power: '25%', blocked: true },
  { id: 'S03', name: 'Eastbridge Residential', x: 78, y: 68, status: 'elevated', med: '73%', water: '77%', power: '77%' },
  { id: 'S04', name: 'Old Town Clinic', x: 34, y: 28, status: 'critical', med: '12%', water: '29%', power: '22%' },
  { id: 'S05', name: 'Riverbend Industrial', x: 14, y: 62, status: 'elevated', med: '80%', water: '82%', power: '46%' },
  { id: 'S06', name: 'Southcrest Highlands', x: 42, y: 84, status: 'elevated', med: '44%', water: '50%', power: '56%' },
  { id: 'S07', name: 'Westfield Transit', x: 22, y: 22, status: 'critical', med: '44%', water: '40%', power: '35%' },
  { id: 'S08', name: 'Greenvalley Suburb', x: 66, y: 80, status: 'stable', med: '92%', water: '95%', power: '90%' },
];

const STATUS_COLOR = {
  critical: '#C94C4C',
  elevated: '#D7A344',
  stable: '#82977D',
};

export function LandingPage({ onLaunchCommandCenter, onOpenGuide }) {
  const [previewSectorId, setPreviewSectorId] = useState('S04');
  const activeSec = PREVIEW_SECTORS.find((s) => s.id === previewSectorId) || PREVIEW_SECTORS[3];

  const scrollToHowItWorks = () => {
    document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="landing-page">
      {/* Top Navigation */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <img
              src={aapadvyuhLogo}
              alt="AAPADVYUH"
              style={{ height: 34, width: 'auto', objectFit: 'contain', display: 'block' }}
            />
            <div className="micro" style={{ fontSize: 8.5, color: '#9AA29D', borderLeft: '1px solid #343D42', paddingLeft: 12 }}>
              CRISIS INTELLIGENCE PLATFORM
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="btn-outline"
              style={{ background: '#2A3236', color: '#F2F0E9', borderColor: '#3D474D' }}
              onClick={onOpenGuide}
            >
              <BookOpen size={13} /> Read Project Guide
            </button>
            <button
              type="button"
              className="btn-outline"
              style={{ background: 'transparent', color: '#F2F0E9', borderColor: '#3D474D' }}
              onClick={scrollToHowItWorks}
            >
              How It Works
            </button>
            <button type="button" className="btn-primary" onClick={onLaunchCommandCenter}>
              Launch Command Center <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="landing-hero">
        <div>
          <div className="landing-eyebrow">
            <span className="dot orange" />
            SIMULATION-FIRST DECISION SUPPORT
          </div>
          <h1 className="landing-h1">Predict the Crisis. Prepare the Response.</h1>
          <p className="landing-lead">
            An intelligent crisis simulation and resource coordination platform that forecasts shortages,
            evaluates constraints and recommends explainable, human-approved responses.
          </p>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            <button type="button" className="btn-primary" style={{ padding: '11px 20px', fontSize: 13 }} onClick={onLaunchCommandCenter}>
              Launch Command Center <ArrowRight size={15} />
            </button>
            <button type="button" className="btn-outline" style={{ padding: '11px 18px', fontSize: 13 }} onClick={onOpenGuide}>
              <BookOpen size={14} /> Read Project Guide (2–3 min)
            </button>
            <button type="button" className="btn-outline" style={{ padding: '11px 16px', fontSize: 13 }} onClick={scrollToHowItWorks}>
              Explore How It Works
            </button>
          </div>
          <div style={{ marginBottom: 20 }}>
            <button
              type="button"
              onClick={onLaunchCommandCenter}
              style={{ background: 'none', border: 'none', padding: 0, color: '#727873', fontSize: 11.5, textDecoration: 'underline', cursor: 'pointer' }}
            >
              Skip guide &amp; explore live platform directly →
            </button>
          </div>

          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', paddingTop: 14, borderTop: '1px solid var(--border-warm)' }}>
            <div>
              <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: '#202629' }}>8 Sectors</div>
              <div className="micro">SIMULATED GRID</div>
            </div>
            <div>
              <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: '#E66B35' }}>4 Hard Rules</div>
              <div className="micro">NEVER OVERRIDDEN</div>
            </div>
            <div>
              <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: '#82977D' }}>100% Human</div>
              <div className="micro">APPROVAL GATE</div>
            </div>
          </div>
        </div>

        {/* Interactive Hero Map Preview */}
        <div className="landing-preview-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span className="mono" style={{ fontSize: 10, color: '#F2F0E9' }}>
              INTERACTIVE CRISIS PREVIEW · CLICK A SECTOR
            </span>
            <span className="pill orange" style={{ background: 'rgba(230,107,53,0.2)', color: '#F2F0E9', borderColor: '#E66B35' }}>
              SIMULATED GRID
            </span>
          </div>

          <div style={{ position: 'relative', background: '#181D20', borderRadius: 8, border: '1px solid #343D42', height: 290, overflow: 'hidden' }}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
              {/* Subtle grid */}
              <defs>
                <pattern id="heroGrid" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(242,240,233,0.06)" strokeWidth="0.3" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#heroGrid)" />

              {/* Threat boundary T01 */}
              <circle cx="72" cy="48" r="14" fill="rgba(201,76,76,0.18)" stroke="#C94C4C" strokeWidth="0.7" strokeDasharray="2 1.5" />
              <text x="72" y="65" textAnchor="middle" fill="#C94C4C" fontSize="2.7" fontFamily="IBM Plex Mono">T01 THREAT ZONE</text>

              {/* Routes from Depot (50, 52) */}
              {PREVIEW_SECTORS.map((s) => (
                <line
                  key={s.id}
                  x1="50"
                  y1="52"
                  x2={s.x}
                  y2={s.y}
                  stroke={s.blocked ? '#C94C4C' : s.id === activeSec.id ? '#E66B35' : 'rgba(242,240,233,0.28)'}
                  strokeWidth={s.id === activeSec.id ? '0.9' : '0.5'}
                  strokeDasharray={s.blocked ? '1.5 1.5' : s.id === activeSec.id ? 'none' : '2 1.5'}
                />
              ))}

              {/* Central Depot */}
              <rect x="47.5" y="49.5" width="5" height="5" rx="1" fill="#E66B35" stroke="#FFFFFF" strokeWidth="0.6" />
              <text x="50" y="58.5" textAnchor="middle" fill="#F2F0E9" fontSize="2.6" fontFamily="IBM Plex Mono">HUB-01</text>

              {/* 8 Interactive Sectors */}
              {PREVIEW_SECTORS.map((s) => {
                const isSel = s.id === activeSec.id;
                return (
                  <g key={s.id} style={{ cursor: 'pointer' }} onClick={() => setPreviewSectorId(s.id)}>
                    {isSel && <circle cx={s.x} cy={s.y} r="4.6" fill="none" stroke="#E66B35" strokeWidth="0.6" />}
                    <circle cx={s.x} cy={s.y} r="2.6" fill={STATUS_COLOR[s.status]} stroke="#FFFFFF" strokeWidth="0.6" />
                    <text x={s.x} y={s.y - 4.2} textAnchor="middle" fill="#F2F0E9" fontSize="2.8" fontFamily="IBM Plex Mono" fontWeight="600">
                      {s.id}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div style={{ marginTop: 12, padding: '10px 12px', background: '#2A3236', borderRadius: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div className="mono" style={{ fontSize: 11, color: '#E66B35' }}>{activeSec.id} · {activeSec.name}</div>
              <div style={{ fontSize: 11, color: '#C5CAC6' }}>
                Med {activeSec.med} · Water {activeSec.water} · Power {activeSec.power}
                {activeSec.blocked ? ' · Route Blocked by T01' : ''}
              </div>
            </div>
            <span className="pill" style={{ background: STATUS_COLOR[activeSec.status], color: '#FFFFFF', border: 'none' }}>
              {activeSec.status.toUpperCase()}
            </span>
          </div>
        </div>
      </section>

      {/* Problem & Solution */}
      <section className="landing-section">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 28, alignItems: 'start' }}>
          <div>
            <div className="eyebrow">The Operational Gap</div>
            <h2 style={{ fontSize: 28, marginBottom: 10 }}>Reactive dashboards show crises after supplies run out.</h2>
            <p style={{ color: '#464C48', fontSize: 14 }}>
              During multi-sector disruptions, dispatchers face competing shortages, blocked corridors, and limited fleet range.
              Without forward burn-rate forecasting and transparent constraint checks, teams improvise under pressure.
            </p>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid var(--border-warm)', borderRadius: 10, padding: 22 }}>
            <div className="eyebrow">The ResilientEdge Approach</div>
            <h3 style={{ fontSize: 18, marginBottom: 8 }}>Forecast, constrain, explain, and keep humans in command.</h3>
            <p style={{ color: '#464C48', fontSize: 13.5, margin: 0 }}>
              ResilientEdge AI is a simulation-based decision-support platform—not an autonomous field controller.
              It predicts upcoming critical thresholds, enforces hard vehicle and threat constraints, and requires explicit operator approval before committing any plan.
            </p>
          </div>
        </div>
      </section>

      {/* 4 Core Pillars */}
      <section className="landing-section" id="how-it-works">
        <div style={{ marginBottom: 24 }}>
          <div className="eyebrow">Core Capabilities</div>
          <h2 style={{ fontSize: 28 }}>Built for high-accountability coordination</h2>
        </div>

        <div className="landing-grid-4">
          <div className="landing-feature-card">
            <TrendingDown size={20} color="#E66B35" style={{ marginBottom: 10 }} />
            <h3 style={{ fontSize: 16, marginBottom: 6 }}>Predictive Resource Intelligence</h3>
            <p style={{ fontSize: 12.5, color: '#5A605C', margin: 0 }}>
              Projects medical, water, and power burn rates across a 1–72 hour horizon to flag imminent shortages before sectors cross critical thresholds.
            </p>
          </div>

          <div className="landing-feature-card">
            <Cpu size={20} color="#E66B35" style={{ marginBottom: 10 }} />
            <h3 style={{ fontSize: 16, marginBottom: 6 }}>Explainable Allocation</h3>
            <p style={{ fontSize: 12.5, color: '#5A605C', margin: 0 }}>
              Breaks down every recommendation into Urgency, Equity, Feasibility, Disruption, and Composite scores alongside plain-language rationale.
            </p>
          </div>

          <div className="landing-feature-card">
            <RouteIcon size={20} color="#E66B35" style={{ marginBottom: 10 }} />
            <h3 style={{ fontSize: 16, marginBottom: 6 }}>Threat-Aware Logistics</h3>
            <p style={{ fontSize: 12.5, color: '#5A605C', margin: 0 }}>
              Continuously checks depot stock, vehicle cargo capacity, round-trip range, and threat-zone route intersections—triggering automatic reallocation on disruption.
            </p>
          </div>

          <div className="landing-feature-card">
            <ShieldCheck size={20} color="#82977D" style={{ marginBottom: 10 }} />
            <h3 style={{ fontSize: 16, marginBottom: 6 }}>Human Approval &amp; Audit</h3>
            <p style={{ fontSize: 12.5, color: '#5A605C', margin: 0 }}>
              Every plan requires Approve, Modify, or Reject with rationale, logged to SQLite with full event replay and delivery lifecycle tracking.
            </p>
          </div>
        </div>
      </section>

      {/* How the Platform Works (Dark Graphite Band) */}
      <section className="landing-section dark-band">
        <div className="landing-section-inner">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 28 }}>
            <div>
              <div className="eyebrow" style={{ color: '#E66B35' }}>Architecture &amp; Workflow</div>
              <h2 style={{ fontSize: 28, color: '#FFFFFF' }}>How ResilientEdge AI coordinates a response</h2>
            </div>
            <button type="button" className="btn-primary" onClick={onLaunchCommandCenter}>
              Open Live Workspace <ArrowRight size={14} />
            </button>
          </div>

          <div className="landing-grid-4">
            {[
              { step: '01', icon: Compass, title: 'Simulate & Forecast', text: 'Inspect 8 sectors, depot stock, and 12h–72h burn-rate projections.' },
              { step: '02', icon: ShieldAlert, title: 'Detect Disruptions', text: 'Expand threats or test What-If scenarios to identify blocked corridors.' },
              { step: '03', icon: CheckCircle2, title: 'Score & Constrain', text: 'Coordinator ranks needs while strictly enforcing stock, range, and route rules.' },
              { step: '04', icon: ShieldCheck, title: 'Approve & Track', text: 'Commanders approve or modify plans and advance deliveries to completion.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} style={{ background: '#2A3236', border: '1px solid #343D42', borderRadius: 10, padding: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                    <span className="mono" style={{ color: '#E66B35', fontSize: 11, fontWeight: 600 }}>STEP {item.step}</span>
                    <Icon size={16} color="#F2F0E9" />
                  </div>
                  <h3 style={{ fontSize: 15.5, color: '#FFFFFF', marginBottom: 6 }}>{item.title}</h3>
                  <p style={{ fontSize: 12.5, color: '#C5CAC6', margin: 0 }}>{item.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final Launch CTA */}
      <section className="landing-section" style={{ textAlign: 'center', padding: '60px 24px' }}>
        <div className="eyebrow">Ready for Demonstration</div>
        <h2 style={{ fontSize: 32, marginBottom: 12 }}>Step into the Command Center</h2>
        <p style={{ color: '#5A605C', maxWidth: 560, margin: '0 auto 24px', fontSize: 14 }}>
          Explore live FastAPI + WebSocket coordination, resource shortage forecasting, non-destructive What-If simulations, and the 12-step Guided Demo.
        </p>
        <button type="button" className="btn-primary" style={{ padding: '12px 24px', fontSize: 14 }} onClick={onLaunchCommandCenter}>
          Launch Command Center <ArrowRight size={16} />
        </button>
      </section>
    </div>
  );
}
