import { Check, Edit3, HeartPulse, Droplets, Zap, Sparkles, Users, XCircle } from 'lucide-react';
import { RESOURCE_UNITS, STATUS_DISPLAY } from '../config/env';

export function HelpDistributionPage({
  sectors,
  currentPlan,
  selectedSectorId,
  onSelectSector,
  isBusy,
  onAskAi,
  onApprove,
  onOpenModify,
  onOpenReject,
}) {
  const isPending = currentPlan?.status === 'pending_approval';
  const allocations = currentPlan?.allocations || [];

  return (
    <section id="section-ai" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Page Title & Ask AI Button */}
      <div
        className="panel"
        style={{ padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}
      >
        <div>
          <h2 style={{ fontSize: 22, marginBottom: 4 }}>Where Should We Send Help?</h2>
          <p style={{ margin: 0, fontSize: 13.5, color: '#475569' }}>
            Check what each village needs, then ask the AI to make a fair and safe plan. A human officer must approve it.
          </p>
        </div>

        <button
          type="button"
          className="btn-primary"
          style={{ padding: '11px 20px', fontSize: 14 }}
          disabled={isBusy}
          onClick={() => onAskAi('ask_ai_button')}
        >
          <Sparkles size={16} />
          {isBusy ? 'AI is thinking...' : 'Ask AI to Make a Plan'}
        </button>
      </div>

      {/* Plain-English AI Recommendation & Human Approval Box */}
      {currentPlan && (
        <div className="panel" style={{ border: '2px solid #2563EB' }}>
          <div className="panel-head" style={{ background: '#EFF6FF' }}>
            <h3 style={{ color: '#1E3A8A', fontSize: 15 }}>
              <Sparkles size={15} color="#2563EB" />
              AI Recommendation ({currentPlan.id})
            </h3>
            <span
              className={`pill ${
                currentPlan.status === 'approved' || currentPlan.status === 'modified'
                  ? 'normal'
                  : currentPlan.status === 'rejected'
                    ? 'critical'
                    : 'warning'
              }`}
            >
              {currentPlan.status === 'pending_approval'
                ? 'WAITING FOR YOUR APPROVAL'
                : currentPlan.status.replace('_', ' ').toUpperCase()}
            </span>
          </div>

          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Approval Buttons */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                className="btn-primary"
                style={{ background: '#16A34A', borderColor: '#16A34A', padding: '10px 18px', fontSize: 13 }}
                disabled={!isPending || isBusy}
                onClick={() => onApprove(currentPlan.id)}
              >
                <Check size={15} /> Approve Plan
              </button>
              <button
                type="button"
                className="btn-outline"
                style={{ padding: '10px 16px', fontSize: 13 }}
                disabled={!isPending || isBusy}
                onClick={onOpenModify}
              >
                <Edit3 size={14} /> Change Plan
              </button>
              <button
                type="button"
                className="btn-danger-outline"
                style={{ padding: '10px 16px', fontSize: 13 }}
                disabled={!isPending || isBusy}
                onClick={onOpenReject}
              >
                <XCircle size={14} /> Reject Plan
              </button>
            </div>

            {allocations.length === 0 ? (
              <div style={{ padding: 14, background: '#F8FAFC', borderRadius: 8, color: '#475569' }}>
                No deliveries could be planned right now because supplies or safe roads are unavailable.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
                {allocations.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: 14,
                      borderRadius: 8,
                      background: '#F8FAFC',
                      border: '1px solid #CBD5E1',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0F172A', marginBottom: 4 }}>
                      Send <strong>{item.amount} {RESOURCE_UNITS[item.resource]}</strong> of{' '}
                      <span style={{ color: '#2563EB', textTransform: 'capitalize' }}>
                        {item.resource === 'power' ? 'electricity' : item.resource}
                      </span>{' '}
                      to <strong>{item.sector_name}</strong>
                    </div>
                    <div style={{ fontSize: 12, color: '#475569', marginBottom: 6 }}>
                      Truck: <strong>{item.vehicle_id}</strong> · Travel time: <strong>{item.estimated_eta_min} min</strong>
                    </div>
                    <div style={{ fontSize: 11.5, color: '#334155', background: '#FFFFFF', padding: '8px 10px', borderRadius: 6, border: '1px solid #E2E8F0' }}>
                      <strong>Why:</strong> {item.reason}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* All Villages in Simple Cards */}
      <div>
        <h3 style={{ fontSize: 16, marginBottom: 10 }}>All Villages &amp; What They Need</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))', gap: 12 }}>
          {sectors.map((sec) => {
            const st = STATUS_DISPLAY[sec.status] || STATUS_DISPLAY.stable;
            const medNeed = Math.max(0, sec.target_levels.medical - sec.current_levels.medical);
            const waterNeed = Math.max(0, sec.target_levels.water - sec.current_levels.water);
            const powerNeed = Math.max(0, sec.target_levels.power - sec.current_levels.power);
            const isSel = sec.id === selectedSectorId;

            return (
              <div
                key={sec.id}
                className="panel"
                onClick={() => onSelectSector(sec.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelectSector(sec.id);
                }}
                style={{
                  padding: 14,
                  cursor: 'pointer',
                  borderColor: isSel ? '#2563EB' : '#E2E8F0',
                  borderWidth: isSel ? 2 : 1,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: '#0F172A' }}>{sec.name}</div>
                    <div style={{ fontSize: 11.5, color: '#64748B', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <Users size={12} /> {sec.population.toLocaleString()} people
                    </div>
                  </div>
                  <span
                    className="pill"
                    style={{ background: `${st.color}18`, color: st.color, borderColor: `${st.color}55` }}
                  >
                    {st.label}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: '#334155', borderTop: '1px solid #F1F5F9', paddingTop: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <HeartPulse size={13} color="#DC2626" /> Medicine needed
                    </span>
                    <strong>{medNeed} kits</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Droplets size={13} color="#2563EB" /> Water needed
                    </span>
                    <strong>{waterNeed} litres</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Zap size={13} color="#EA580C" /> Electricity needed
                    </span>
                    <strong>{powerNeed} units</strong>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
