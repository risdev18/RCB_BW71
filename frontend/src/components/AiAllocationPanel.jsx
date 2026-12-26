import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Edit3, HelpCircle, RefreshCw, Sparkles, XCircle } from 'lucide-react';
import { RESOURCE_UNITS } from '../config/env';
import { formatRelativeTime, getFulfillmentPct } from '../utils/coordinates';

const RESOURCE_BADGE = {
  medical: { label: 'MEDICAL', color: '#E66B35', bg: 'rgba(230, 107, 53, 0.12)', border: 'rgba(230, 107, 53, 0.4)' },
  water: { label: 'WATER', color: '#4B6B44', bg: 'rgba(130, 151, 125, 0.16)', border: 'rgba(130, 151, 125, 0.45)' },
  power: { label: 'POWER', color: '#9A721E', bg: 'rgba(215, 163, 68, 0.16)', border: 'rgba(215, 163, 68, 0.45)' },
};

export function AiAllocationPanel({
  currentPlan,
  previousPlan,
  selectedSector,
  isBusy,
  onApprove,
  onOpenModify,
  onOpenReject,
  onRegenerate,
}) {
  const [showAll, setShowAll] = useState(false);
  const [inspectedAllocId, setInspectedAllocId] = useState(null);

  if (!currentPlan) {
    return (
      <section className="panel ai-panel" id="section-ai">
        <div className="panel-head">
          <h3>
            <Sparkles size={14} color="#E66B35" />
            Explainable AI allocation
          </h3>
          <span className="micro">COORDINATOR</span>
        </div>
        <div className="panel-body">
          <div className="skeleton" style={{ height: 18, width: '65%', marginBottom: 12 }} />
          <div className="skeleton" style={{ height: 88, marginBottom: 10 }} />
          <div className="skeleton" style={{ height: 88, marginBottom: 10 }} />
          <div className="skeleton" style={{ height: 64 }} />
        </div>
      </section>
    );
  }

  const isPending = currentPlan.status === 'pending_approval';
  const statusLabel =
    {
      pending_approval: 'AWAITING HUMAN APPROVAL',
      approved: 'APPROVED · DISPATCHED',
      modified: 'MODIFIED · APPROVED',
      rejected: 'REJECTED BY OPERATOR',
      superseded: 'SUPERSEDED BY NEW PLAN',
    }[currentPlan.status] || currentPlan.status.toUpperCase();

  const sorted = [...currentPlan.allocations].sort((a, b) => {
    const aSel = selectedSector && a.sector === selectedSector.id ? 1 : 0;
    const bSel = selectedSector && b.sector === selectedSector.id ? 1 : 0;
    if (aSel !== bSel) return bSel - aSel;
    return b.scores.composite - a.scores.composite;
  });

  const visibleRecs = showAll ? sorted : sorted.slice(0, 4);
  const focalRec =
    sorted.find((a) => a.id === inspectedAllocId) ||
    (selectedSector && sorted.find((a) => a.sector === selectedSector.id)) ||
    sorted[0] ||
    null;

  const lowerRanked = focalRec
    ? sorted.filter((a) => a.sector !== focalRec.sector).slice(0, 2)
    : [];
  const fulfillmentDelta =
    previousPlan && previousPlan.id !== currentPlan.id
      ? Number(
          (
            currentPlan.metrics.overall_fulfillment_pct -
            previousPlan.metrics.overall_fulfillment_pct
          ).toFixed(1)
        )
      : null;

  return (
    <section className="panel ai-panel" id="section-ai" aria-label="AI Resource Allocation">
      <div className="panel-head">
        <h3>
          <Sparkles size={14} color="#E66B35" />
          Explainable AI allocation
        </h3>
        <span className="micro">{currentPlan.allocations.length} ALLOCATIONS</span>
      </div>

      <div className="panel-body" style={{ display: 'flex', flexDirection: 'column' }}>
        <div className="ai-status-row">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#202629', fontWeight: 600 }}>
            <span
              className={`dot ${
                currentPlan.status === 'rejected' || currentPlan.status === 'superseded'
                  ? 'red'
                  : currentPlan.status === 'approved' || currentPlan.status === 'modified'
                    ? 'green'
                    : 'orange'
              }`}
            />
            {statusLabel}
          </span>
          <span style={{ color: '#727873' }}>{formatRelativeTime(currentPlan.created_at)}</span>
        </div>

        {/* Human Approval Controls right at the top when pending */}
        <div className="ai-actions" style={{ marginBottom: 10 }}>
          <button
            type="button"
            className="btn-primary"
            disabled={!isPending || isBusy}
            onClick={() => onApprove(currentPlan.id)}
          >
            <Check size={13} />
            {currentPlan.status === 'approved'
              ? 'Approved'
              : currentPlan.status === 'modified'
                ? 'Modified'
                : 'Approve Plan'}
          </button>
          <button
            type="button"
            className="btn-outline"
            disabled={!isPending || isBusy}
            onClick={onOpenModify}
          >
            <Edit3 size={12} /> Modify
          </button>
          <button
            type="button"
            className="btn-danger-outline"
            disabled={!isPending || isBusy}
            onClick={onOpenReject}
          >
            <XCircle size={12} /> Reject
          </button>
        </div>

        {previousPlan && previousPlan.id !== currentPlan.id && (
          <div className="plan-compare-strip">
            <span className="micro">VS PREVIOUS ({previousPlan.id})</span>
            <span className="mono" style={{ fontSize: 10, fontWeight: 600, color: fulfillmentDelta >= 0 ? '#4B6B44' : '#C94C4C' }}>
              {previousPlan.metrics.overall_fulfillment_pct}% → {currentPlan.metrics.overall_fulfillment_pct}% ({fulfillmentDelta >= 0 ? `+${fulfillmentDelta}` : fulfillmentDelta}%)
            </span>
          </div>
        )}

        <div className="rec-list">
          {visibleRecs.length === 0 ? (
            <div className="rec-card" style={{ color: '#727873', fontSize: 11.5 }}>
              No feasible allocations under current depot stock &amp; threat constraints.
            </div>
          ) : (
            visibleRecs.map((rec, idx) => {
              const isSelectedRec = selectedSector && rec.sector === selectedSector.id;
              const isInspected = focalRec && focalRec.id === rec.id;
              const rb = RESOURCE_BADGE[rec.resource] || RESOURCE_BADGE.medical;
              return (
                <div
                  key={rec.id}
                  className={`rec-card${isSelectedRec ? ' selected-sector' : ''}${isInspected ? ' inspected' : ''}`}
                  onClick={() => setInspectedAllocId(rec.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setInspectedAllocId(rec.id);
                  }}
                >
                  <div className="rec-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span
                        className="pill"
                        style={{ background: rb.bg, color: rb.color, borderColor: rb.border }}
                      >
                        {rb.label}
                      </span>
                      <span className="micro" style={{ fontSize: 8.5 }}>
                        #{String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: '#202629' }}>
                      COMP {rec.scores.composite.toFixed(2)}
                    </span>
                  </div>

                  <div className="rec-sector">
                    {rec.sector} · {rec.sector_name}
                  </div>

                  <div className="rec-grid">
                    <span>
                      Allocated:{' '}
                      <strong>
                        {rec.amount} {RESOURCE_UNITS[rec.resource]}
                      </strong>
                    </span>
                    <span>
                      Vehicle: <strong>{rec.vehicle_id}</strong>
                    </span>
                    <span>
                      Route: <strong>{rec.route_id}</strong>
                    </span>
                    <span>
                      ETA: <strong>{rec.estimated_eta_min} min</strong>
                    </span>
                  </div>

                  <div className="score-chips">
                    <span title="Triage Urgency">URG {rec.scores.urgency.toFixed(2)}</span>
                    <span title="Equity Gap">EQ {rec.scores.equity.toFixed(2)}</span>
                    <span title="Logistics Feasibility">FEAS {rec.scores.feasibility.toFixed(2)}</span>
                    <span title="Disruption Risk">DISP {rec.scores.disruption.toFixed(2)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {sorted.length > 4 && (
          <button
            type="button"
            className="btn-outline"
            style={{ marginBottom: 10, justifyContent: 'center', fontSize: 11, padding: '5px 10px' }}
            onClick={() => setShowAll((v) => !v)}
          >
            {showAll ? (
              <>
                <ChevronUp size={12} /> Show top 4 allocations
              </>
            ) : (
              <>
                <ChevronDown size={12} /> Show all {sorted.length} allocations
              </>
            )}
          </button>
        )}

        {/* Decision Explanation */}
        <div className="reason-box">
          <h4>Decision explanation {focalRec ? `(${focalRec.sector} · ${focalRec.resource.toUpperCase()})` : ''}</h4>
          <p>
            {focalRec
              ? focalRec.reason
              : selectedSector
                ? `${selectedSector.name} has ${getFulfillmentPct(
                    selectedSector.current_levels.medical,
                    selectedSector.target_levels.medical
                  )}% medical and ${getFulfillmentPct(
                    selectedSector.current_levels.water,
                    selectedSector.target_levels.water
                  )}% water reserves remaining. All routes are checked against active threat zones.`
                : 'Select an allocation card to inspect its triage, equity, and constraint justification.'}
          </p>
        </div>

        {/* Why Not Another Sector? */}
        {(lowerRanked.length > 0 ||
          currentPlan.rejected_constraints_log?.length > 0 ||
          currentPlan.conflict_resolutions?.length > 0) && (
          <div className="why-not-box">
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
              <HelpCircle size={12} color="#E66B35" />
              <span className="micro" style={{ color: '#202629', fontWeight: 600 }}>WHY NOT ANOTHER SECTOR?</span>
            </div>
            {focalRec && lowerRanked.length > 0 && (
              <div style={{ fontSize: 10.5, color: '#464C48', marginBottom: 4 }}>
                {focalRec.sector} ({focalRec.resource}) scored{' '}
                <strong>{focalRec.scores.composite.toFixed(2)}</strong> vs.{' '}
                {lowerRanked.map((lr) => `${lr.sector} (${lr.scores.composite.toFixed(2)})`).join(', ')}.
              </div>
            )}
            {currentPlan.conflict_resolutions?.slice(0, 2).map((c, i) => (
              <div key={i} style={{ fontSize: 10.5, color: '#845E17', marginTop: 2 }}>
                • {c}
              </div>
            ))}
            {currentPlan.rejected_constraints_log?.slice(0, 2).map((r, i) => (
              <div key={i} style={{ fontSize: 10.5, color: '#932B2B', marginTop: 2 }}>
                • {r}
              </div>
            ))}
          </div>
        )}

        <div className="impact-row">
          <span className="micro" style={{ color: '#41593D', fontWeight: 600 }}>
            PLAN METRICS · {currentPlan.metrics.total_allocated_units} UNITS
          </span>
          <span className="mono" style={{ color: '#41593D', fontWeight: 700, fontSize: 11.5 }}>
            {currentPlan.metrics.overall_fulfillment_pct}% fulfillment · EQ {Math.round(currentPlan.metrics.equity_score * 100)}%
          </span>
        </div>

        {!isPending && (
          <button
            type="button"
            className="btn-outline"
            style={{ marginTop: 4, justifyContent: 'center', width: '100%' }}
            disabled={isBusy}
            onClick={() => onRegenerate('operator_refresh')}
          >
            <RefreshCw size={12} /> Generate New Allocation Plan
          </button>
        )}

        {currentPlan.reviewed_by && (
          <div className="micro" style={{ marginTop: 8, fontSize: 9, color: '#727873' }}>
            {currentPlan.status.toUpperCase()} by {currentPlan.reviewed_by} ·{' '}
            {currentPlan.review_reason}
          </div>
        )}

        <div className="ai-footer-row" style={{ marginTop: 'auto', paddingTop: 10 }}>
          <span>HARD CONSTRAINTS: VERIFIED</span>
          <span style={{ color: '#E66B35', fontWeight: 600 }}>{currentPlan.id}</span>
        </div>
      </div>
    </section>
  );
}
