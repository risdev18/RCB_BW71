import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Droplets,
  HeartPulse,
  Play,
  ShieldCheck,
  Truck,
  UserCheck,
  Zap,
} from 'lucide-react';
import aapadvyuhLogo from '../assets/aapadvyuh-logo.png';

const FIVE_STEPS = [
  {
    num: 'STEP 1',
    title: 'A Disaster Happens',
    desc: 'Three villages (Village A, Village B, and Village C) are hit and need help right away.',
    visual: '3 villages need help',
    color: '#DC2626',
  },
  {
    num: 'STEP 2',
    title: 'Check What They Need',
    desc: 'Teams check how much medicine, clean water, and electricity each village is missing.',
    visual: 'Medicine · Water · Power',
    color: '#EA580C',
  },
  {
    num: 'STEP 3',
    title: 'AI Makes a Plan',
    desc: 'AI compares what villages need with what is in the rescue centre and finds the safest, fairest plan.',
    visual: 'Best match in seconds',
    color: '#2563EB',
  },
  {
    num: 'STEP 4',
    title: 'Rescue Team Approves',
    desc: 'A human officer reads the AI reason, and chooses to Approve, Change, or Reject the plan.',
    visual: 'Humans stay in control',
    color: '#0F172A',
  },
  {
    num: 'STEP 5',
    title: 'Help Is Delivered',
    desc: 'Trucks carry supplies along safe roads and update each village as Waiting → On the way → Delivered.',
    visual: 'Supplies reach people',
    color: '#16A34A',
  },
];

export function LandingPage({ onLaunchCommandCenter, onOpenGuide, onRunExample }) {
  const [exampleRunning, setExampleRunning] = useState(false);
  const [exampleResult, setExampleResult] = useState(null);
  const [exampleApproved, setExampleApproved] = useState(false);

  const scrollToHowItWorks = () => {
    document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleTryExample = async () => {
    setExampleRunning(true);
    setExampleApproved(false);
    if (onRunExample) {
      const res = await onRunExample();
      setExampleResult(res);
    } else {
      setExampleResult({ simulated: true });
    }
    setExampleRunning(false);
  };

  const topAllocations = exampleResult?.after?.allocations?.slice(0, 3) || [];

  return (
    <div className="landing-page" style={{ background: '#F8FAFC', color: '#0F172A' }}>
      {/* Clean Dark Navy Top Bar */}
      <header className="landing-nav" style={{ background: '#0F172A', borderBottom: '1px solid #1E293B' }}>
        <div className="landing-nav-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <img
              src={aapadvyuhLogo}
              alt="AAPADVYUH"
              style={{ height: 34, width: 'auto', objectFit: 'contain', display: 'block' }}
            />
            <span
              className="mono"
              style={{
                fontSize: 10,
                color: '#CBD5E1',
                borderLeft: '1px solid #334155',
                paddingLeft: 12,
              }}
            >
              AI DISASTER HELP PLANNER
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-outline"
              style={{ background: '#1E293B', color: '#F8FAFC', borderColor: '#334155' }}
              onClick={onOpenGuide}
            >
              <BookOpen size={13} /> Project Guide
            </button>
            <button
              type="button"
              className="btn-outline"
              style={{ background: 'transparent', color: '#F8FAFC', borderColor: '#334155' }}
              onClick={scrollToHowItWorks}
            >
              See How It Works
            </button>
            <button type="button" className="btn-primary" onClick={onLaunchCommandCenter}>
              Open Dashboard <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="landing-hero" style={{ paddingTop: 52, paddingBottom: 40 }}>
        <div>
          <div
            className="landing-eyebrow"
            style={{ background: '#EFF6FF', borderColor: '#BFDBFE', color: '#1D4ED8', fontWeight: 600 }}
          >
            <span className="dot" style={{ background: '#2563EB' }} />
            AI HELPS RESCUE TEAMS SEND THE RIGHT SUPPLIES TO THE RIGHT PEOPLE AT THE RIGHT TIME
          </div>

          <h1 className="landing-h1" style={{ color: '#0F172A' }}>
            Helping People When Disasters Happen.
          </h1>

          <p className="landing-lead" style={{ color: '#334155', fontSize: 17 }}>
            When a disaster happens, many villages need help. Our AI helps rescue teams decide where
            medicine, water and electricity should go.
          </p>

          {/* Two Primary Buttons */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 28 }}>
            <button
              type="button"
              className="btn-primary"
              style={{ padding: '12px 22px', fontSize: 14 }}
              onClick={scrollToHowItWorks}
            >
              See How It Works
            </button>
            <button
              type="button"
              className="btn-outline"
              style={{ padding: '12px 22px', fontSize: 14, borderColor: '#0F172A', fontWeight: 600 }}
              onClick={onLaunchCommandCenter}
            >
              Open Dashboard <ArrowRight size={15} />
            </button>
          </div>

          {/* 3 Simple Supply Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
            <div className="landing-feature-card" style={{ padding: 14 }}>
              <HeartPulse size={22} color="#DC2626" style={{ marginBottom: 8 }} />
              <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 4 }}>Medicine</div>
              <div style={{ fontSize: 12, color: '#475569' }}>Medicine for people who are sick.</div>
            </div>
            <div className="landing-feature-card" style={{ padding: 14 }}>
              <Droplets size={22} color="#2563EB" style={{ marginBottom: 8 }} />
              <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 4 }}>Clean Water</div>
              <div style={{ fontSize: 12, color: '#475569' }}>Clean water for people who need drinking water.</div>
            </div>
            <div className="landing-feature-card" style={{ padding: 14 }}>
              <Zap size={22} color="#EA580C" style={{ marginBottom: 8 }} />
              <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 4 }}>Electricity</div>
              <div style={{ fontSize: 12, color: '#475569' }}>Electricity for villages without power.</div>
            </div>
          </div>
        </div>

        {/* Simple Interactive Disaster Example Card */}
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: 14,
            padding: 24,
            boxShadow: '0 14px 36px rgba(15, 23, 42, 0.08)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
            <span className="pill" style={{ background: '#EFF6FF', color: '#1D4ED8', borderColor: '#BFDBFE' }}>
              INTERACTIVE EXAMPLE (SIMULATED)
            </span>
            <span className="micro">TAKES 10 SECONDS</span>
          </div>

          <h2 style={{ fontSize: 20, marginBottom: 8, color: '#0F172A' }}>
            Imagine 3 villages need help, but supplies are limited.
          </h2>
          <p style={{ fontSize: 13, color: '#475569', marginTop: 0, marginBottom: 14 }}>
            Which village should receive help first? Click below to watch our real AI decide.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 16 }}>
            <div style={{ padding: 10, borderRadius: 8, background: '#FEF2F2', border: '1px solid #FECACA' }}>
              <div style={{ fontWeight: 700, fontSize: 12.5, color: '#991B1B' }}>Village A</div>
              <div style={{ fontSize: 11.5, color: '#7F1D1D', marginTop: 2 }}>Needs Medicine</div>
            </div>
            <div style={{ padding: 10, borderRadius: 8, background: '#EFF6FF', border: '1px solid #BFDBFE' }}>
              <div style={{ fontWeight: 700, fontSize: 12.5, color: '#1E40AF' }}>Village B</div>
              <div style={{ fontSize: 11.5, color: '#1E3A8A', marginTop: 2 }}>Needs Water</div>
            </div>
            <div style={{ padding: 10, borderRadius: 8, background: '#FFF7ED', border: '1px solid #FED7AA' }}>
              <div style={{ fontWeight: 700, fontSize: 12.5, color: '#9A3412' }}>Village C</div>
              <div style={{ fontSize: 11.5, color: '#7C2D12', marginTop: 2 }}>Needs Electricity</div>
            </div>
          </div>

          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%', padding: '11px 16px', fontSize: 13.5 }}
            disabled={exampleRunning}
            onClick={handleTryExample}
          >
            <Play size={14} />
            {exampleRunning ? 'AI is checking needs and safe roads...' : 'Try a Disaster Example'}
          </button>

          {exampleResult && (
            <div
              style={{
                marginTop: 14,
                padding: 14,
                borderRadius: 10,
                background: exampleApproved ? '#F0FDF4' : '#F8FAFC',
                border: `1px solid ${exampleApproved ? '#86EFAC' : '#CBD5E1'}`,
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 13, color: '#0F172A', marginBottom: 6 }}>
                {exampleApproved
                  ? 'Approved! Rescue trucks are now on the way (Simulated).'
                  : 'AI Recommendation (Waiting for Human Approval):'}
              </div>
              {topAllocations.length > 0 ? (
                <ul style={{ margin: '0 0 10px 16px', padding: 0, fontSize: 12.5, color: '#334155', lineHeight: 1.6 }}>
                  {topAllocations.map((a) => (
                    <li key={a.id}>
                      Send <strong>{a.amount} {a.resource}</strong> to <strong>{a.sector_name}</strong> ({a.vehicle_id}, {a.estimated_eta_min} min)
                    </li>
                  ))}
                </ul>
              ) : (
                <p style={{ fontSize: 12.5, color: '#334155', margin: '0 0 10px' }}>
                  Village A urgently needs medicine first. AI recommends sending medicine to Village A, water to Village B, and power to Village C along safe roads.
                </p>
              )}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {!exampleApproved && (
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ background: '#16A34A', borderColor: '#16A34A', padding: '7px 14px', fontSize: 12 }}
                    onClick={() => setExampleApproved(true)}
                  >
                    <CheckCircle2 size={13} /> Approve Example Plan
                  </button>
                )}
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '7px 14px', fontSize: 12 }}
                  onClick={onLaunchCommandCenter}
                >
                  Open Full Dashboard <ArrowRight size={13} />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Problem Statement Band */}
      <section className="landing-section" style={{ paddingTop: 36, paddingBottom: 36 }}>
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '26px 28px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 24,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ maxWidth: 680 }}>
            <div className="eyebrow" style={{ color: '#2563EB' }}>WHY THIS MATTERS</div>
            <h2 style={{ fontSize: 24, marginBottom: 8 }}>The Problem We Solve</h2>
            <p style={{ fontSize: 15, color: '#334155', margin: 0 }}>
              &ldquo;Imagine three villages need help, but we have limited supplies. Which village should
              receive help first? Our AI helps find the best distribution plan.&rdquo;
            </p>
          </div>
          <button type="button" className="btn-primary" style={{ padding: '11px 20px' }} onClick={onLaunchCommandCenter}>
            Open Dashboard <ArrowRight size={14} />
          </button>
        </div>
      </section>

      {/* Five-Step Visual Explanation */}
      <section className="landing-section" id="how-it-works">
        <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 32px' }}>
          <div className="eyebrow" style={{ color: '#2563EB' }}>SIMPLE 5-STEP EXPLANATION</div>
          <h2 style={{ fontSize: 30, marginBottom: 8 }}>How AAPADVYUH Works</h2>
          <p style={{ fontSize: 14.5, color: '#475569', margin: 0 }}>
            From the moment a disaster hits to supplies arriving safely—humans always stay in charge.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
          {FIVE_STEPS.map((st, idx) => (
            <div
              key={st.num}
              style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderTop: `4px solid ${st.color}`,
                borderRadius: 10,
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div>
                <div className="mono" style={{ fontSize: 10, fontWeight: 700, color: st.color, marginBottom: 6 }}>
                  {st.num}
                </div>
                <h3 style={{ fontSize: 16, marginBottom: 6, color: '#0F172A' }}>{st.title}</h3>
                <p style={{ fontSize: 12.5, color: '#475569', margin: 0, lineHeight: 1.5 }}>{st.desc}</p>
              </div>
              <div
                className="mono"
                style={{
                  fontSize: 10,
                  padding: '5px 8px',
                  borderRadius: 6,
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  color: '#0F172A',
                  fontWeight: 600,
                }}
              >
                {idx === 0 && '3 villages need help'}
                {idx === 1 && 'Check medicine, water, power'}
                {idx === 2 && 'AI finds fair & safe plan'}
                {idx === 3 && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <UserCheck size={12} color="#16A34A" /> {st.visual}
                  </span>
                )}
                {idx === 4 && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Truck size={12} color="#16A34A" /> {st.visual}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Final Launch CTA */}
      <section className="landing-section dark-band" style={{ background: '#0F172A', textAlign: 'center', padding: '52px 24px' }}>
        <div className="landing-section-inner">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#93C5FD', fontSize: 11, fontFamily: 'var(--font-mono)', marginBottom: 10 }}>
            <ShieldCheck size={14} /> SIMULATION-BASED DECISION SUPPORT · HUMANS ALWAYS APPROVE
          </div>
          <h2 style={{ fontSize: 30, color: '#FFFFFF', marginBottom: 12 }}>
            Ready to See the Live Dashboard?
          </h2>
          <p style={{ color: '#CBD5E1', maxWidth: 540, margin: '0 auto 22px', fontSize: 14 }}>
            Explore all 8 villages, ask the AI to make a plan, test a blocked road, and track deliveries step by step.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn-primary" style={{ padding: '12px 24px', fontSize: 14 }} onClick={onLaunchCommandCenter}>
              Open Dashboard <ArrowRight size={15} />
            </button>
            <button
              type="button"
              className="btn-outline"
              style={{ background: '#1E293B', color: '#FFFFFF', borderColor: '#334155', padding: '12px 20px', fontSize: 14 }}
              onClick={onOpenGuide}
            >
              <BookOpen size={14} /> Read Project Guide
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
