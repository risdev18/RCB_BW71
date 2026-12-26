import { ArrowRight, BookOpen, CheckCircle2, Cpu, Layers, ShieldAlert, TrendingDown, X } from 'lucide-react';

export function ProjectGuideModal({ open, onClose, onLaunchCommandCenter }) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="ResilientEdge AI Project Guide">
      <div className="modal-card" style={{ maxWidth: 820 }}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BookOpen size={17} color="#E66B35" />
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15 }}>
                ResilientEdge AI — Project Guide
              </div>
              <div className="mono" style={{ fontSize: 9.5, color: '#9AA29D' }}>
                OPTIONAL 2–3 MINUTE READ · REAL IMPLEMENTED ARCHITECTURE
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Project Guide"
            style={{ background: 'none', border: 'none', color: '#F2F0E9', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ background: '#F2F0E9', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* 1. Problem Statement & 2. Our Solution */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
            <div style={{ background: '#FFFFFF', border: '1px solid #DDDCD4', borderRadius: 8, padding: 14 }}>
              <div className="eyebrow">01 · Problem Statement</div>
              <h4 style={{ fontSize: 14, marginBottom: 6 }}>Reactive crisis tools miss cascading shortages</h4>
              <p style={{ margin: 0, fontSize: 12, color: '#464C48', lineHeight: 1.5 }}>
                During multi-sector disasters, emergency coordinators face simultaneous deficits in medical kits, drinking water, and power while threat zones block corridors and vehicles have strict cargo and round-trip range limits.
              </p>
            </div>

            <div style={{ background: '#FFFFFF', border: '1px solid #DDDCD4', borderRadius: 8, padding: 14 }}>
              <div className="eyebrow">02 · Our Solution</div>
              <h4 style={{ fontSize: 14, marginBottom: 6 }}>Predict, constrain, explain, and keep humans in control</h4>
              <p style={{ margin: 0, fontSize: 12, color: '#464C48', lineHeight: 1.5 }}>
                ResilientEdge AI forecasts sector burn rates over 1–72 hours, enforces hard logistics and threat-zone rules, explains every allocation score in plain language, and requires human approval before committing any plan.
              </p>
            </div>
          </div>

          {/* 3. How It Works */}
          <div style={{ background: '#202629', color: '#F2F0E9', borderRadius: 8, padding: 14 }}>
            <div className="eyebrow" style={{ color: '#E66B35' }}>03 · How It Works (Backend Pipeline)</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginTop: 8 }}>
              {[
                { step: '1. Simulation Engine', desc: 'Deterministic 8-sector state, depot stock, 4 vehicles & routes.' },
                { step: '2. Intelligence Agent', desc: 'Emits event-driven alerts on route blocks, spikes & predicted shortages.' },
                { step: '3. Scoring & Rules', desc: 'Triage, Equity, Logistics & Disruption scores + 4 hard constraints.' },
                { step: '4. Human Approval', desc: 'Approve, Modify, or Reject with rationale logged to SQLite.' },
              ].map((item) => (
                <div key={item.step} style={{ background: '#2A3236', border: '1px solid #343D42', borderRadius: 6, padding: 10 }}>
                  <div className="mono" style={{ fontSize: 10, color: '#E66B35', fontWeight: 600 }}>{item.step}</div>
                  <div style={{ fontSize: 11, color: '#C5CAC6', marginTop: 4 }}>{item.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Key Features */}
          <div style={{ background: '#FFFFFF', border: '1px solid #DDDCD4', borderRadius: 8, padding: 14 }}>
            <div className="eyebrow">04 · Key Implemented Features</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, marginTop: 6 }}>
              <div style={{ fontSize: 11.5, color: '#202629' }}>
                <TrendingDown size={13} color="#E66B35" style={{ verticalAlign: 'middle', marginRight: 5 }} />
                <strong>Shortage Predictor:</strong> 1–72h burn-rate forecasts, Risk Heatmap &amp; Prevention Window (<code>GET /predictions</code>).
              </div>
              <div style={{ fontSize: 11.5, color: '#202629' }}>
                <ShieldAlert size={13} color="#C94C4C" style={{ verticalAlign: 'middle', marginRight: 5 }} />
                <strong>Threat &amp; Route Safety:</strong> Dynamic threat expansion blocks intersecting routes &amp; triggers reallocation.
              </div>
              <div style={{ fontSize: 11.5, color: '#202629' }}>
                <Cpu size={13} color="#E66B35" style={{ verticalAlign: 'middle', marginRight: 5 }} />
                <strong>Explainable Equity Scoring:</strong> Urgency, Equity, Feasibility, Disruption &amp; &ldquo;Why not another sector?&rdquo;.
              </div>
              <div style={{ fontSize: 11.5, color: '#202629' }}>
                <CheckCircle2 size={13} color="#82977D" style={{ verticalAlign: 'middle', marginRight: 5 }} />
                <strong>What-If &amp; Audit Replay:</strong> Non-destructive scenario simulator, delivery tracking &amp; SQLite event replay.
              </div>
            </div>
          </div>

          {/* 5. Tech Stack & 6. Limitations */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
            <div style={{ background: '#FFFFFF', border: '1px solid #DDDCD4', borderRadius: 8, padding: 14 }}>
              <div className="eyebrow">05 · Technology Stack</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Layers size={14} color="#E66B35" />
                <strong style={{ fontSize: 13 }}>Full-Stack Architecture</strong>
              </div>
              <p style={{ margin: 0, fontSize: 11.5, color: '#464C48', lineHeight: 1.5 }}>
                <strong>Backend:</strong> Python 3.11, FastAPI, Pydantic, WebSockets, SQLite audit log.<br />
                <strong>Frontend:</strong> React 18, Vite, Leaflet (OpenStreetMap), Recharts, Lucide Icons.
              </p>
            </div>

            <div style={{ background: '#FAF9F5', border: '1px solid #D7A344', borderRadius: 8, padding: 14 }}>
              <div className="eyebrow" style={{ color: '#845E17' }}>06 · Limitations &amp; Scope</div>
              <p style={{ margin: 0, fontSize: 11.5, color: '#464C48', lineHeight: 1.5 }}>
                ResilientEdge AI is a <strong>simulation-based decision-support platform</strong> using deterministic seeded data (<code>seed=42</code>) and simulated coordinates. It does not control real-world emergency operations or replace authorized field commanders.
              </p>
            </div>
          </div>
        </div>

        <div className="modal-foot" style={{ justifyContent: 'space-between' }}>
          <button type="button" className="btn-outline" onClick={onClose}>
            Skip &amp; Explore Platform
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              onClose();
              if (onLaunchCommandCenter) onLaunchCommandCenter();
            }}
          >
            Launch Command Center <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
