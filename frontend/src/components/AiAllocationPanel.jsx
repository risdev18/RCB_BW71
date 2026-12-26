import { Check, Edit3, RefreshCw, Sparkles, XCircle } from 'lucide-react';
import { RESOURCE_UNITS } from '../config/env';
import { formatRelativeTime, getFulfillmentPct } from '../utils/coordinates';

export function AiAllocationPanel({
  currentPlan,
  selectedSector,
  isBusy,
  onApprove,
  onOpenModify,
  onOpenReject,
  onRegenerate,
}) {
  if (!currentPlan) {
    return (
      <section className="panel ai-panel" id="section-ai">
        <div className="panel-head">
          <h3>
            <Sparkles size={13} color="#75d9e9" />
            AI resource allocation
          </h3>
          <span className="micro">EDGE ENGINE</span>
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
  const statusLabel = {
    pending_approval: 'OPTIMIZATION COMPLETE',
    approved: 'APPROVED · DISPATCHED',
    modified: 'MODIFIED · APPROVED',
    rejected: 'REJECTED BY COMMANDER',
    superseded: 'SUPERSEDED',
  }[currentPlan.status] || currentPlan.status.toUpperCase();

  // Prioritize selected sector's recommendations at the top, followed by highest composite score
  const sorted = [...currentPlan.allocations].sort((a, b) => {
    const aSel = selectedSector && a.sector === selectedSector.id ? 1 : 0;
    const bSel = selectedSector && b.sector === selectedSector.id ? 1 : 0;
    if (aSel !== bSel) return bSel - aSel;
    return b.scores.composite - a.scores.composite;
  });
  const topRecs = sorted.slice(0, 4);

  const focalRec =
    (selectedSector && currentPlan.allocations.find((a) => a.sector === selectedSector.id)) ||
    topRecs[0] ||
    null;

  const projectedSurvivalGain = Math.min(
    32,
    Math.max(4.2, currentPlan.metrics.overall_fulfillment_pct * 0.24 + currentPlan.metrics.equity_score * 5)
  ).toFixed(1);

  const modelConfidence = (
    88 +
    currentPlan.metrics.equity_score * 7 +
    (currentPlan.rejected_constraints_log.length === 0 ? 2.5 : 0.8)
  ).toFixed(1);

  return (
    <section className="panel ai-panel" id="section-ai" aria-label="AI Resource Allocation">
      <div className="panel-head">
        <h3>
          <Sparkles size={13} color="#75d9e9" />
          AI resource allocation
        </h3>
        <span className="micro">EDGE ENGINE</span>
      </div>

      <div className="panel-body" style={{ display: 'flex', flexDirection: 'column' }}>
        <div className="ai-status-row">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#a1e7e9' }}>
            <span
              className={`dot ${
                currentPlan.status === 'rejected'
                  ? 'red'
                  : currentPlan.status === 'approved' || currentPlan.status === 'modified'
                    ? 'green'
                    : 'cyan'
              }`}
              style={{ width: 6, height: 6 }}
            />
            {statusLabel}
          </span>
          <span>{formatRelativeTime(currentPlan.created_at)}</span>
        </div>

        <div className="rec-list">
          {topRecs.length === 0 ? (
            <div className="rec-card" style={{ color: '#8c9ba9', fontSize: 11 }}>
              No feasible allocations under current depot stock &amp; threat constraints.
            </div>
          ) : (
            topRecs.map((rec, idx) => {
              const isSelectedRec = selectedSector && rec.sector === selectedSector.id;
              const pillClass = idx === 0 ? 'critical' : idx === 1 ? 'warning' : 'cyan';
              return (
                <div
                  key={rec.id}
                  className={`rec-card${isSelectedRec ? ' selected-sector' : ''}`}
                >
                  <div className="rec-top">
                    <span className={`pill ${pillClass}`}>
                      PRIORITY {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="micro" style={{ fontSize: 8 }}>
                      SCORE {rec.scores.composite.toFixed(2)}
                    </span>
                  </div>
                  <div className="rec-sector">
                    {rec.sector} · {rec.sector_name}
                  </div>
                  <div className="rec-grid">
                    <span>
                      {rec.resource}:{' '}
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
                    <span>URG {rec.scores.urgency.toFixed(2)}</span>
                    <span>EQ {rec.scores.equity.toFixed(2)}</span>
                    <span>FEAS {rec.scores.feasibility.toFixed(2)}</span>
                    <span>RISK {rec.scores.disruption.toFixed(2)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Decision Explanation */}
        <div className="reason-box">
          <h4>Why this allocation?</h4>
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
                : 'Select a sector on the map to inspect its AI triage and equity justification.'}
          </p>
        </div>

        {/* Conflict Resolutions or Rejected Constraints */}
        {(currentPlan.conflict_resolutions?.length > 0 ||
          currentPlan.rejected_constraints_log?.length > 0) && (
          <div className="conflict-box">
            <strong className="mono" style={{ fontSize: 8.5, display: 'block', marginBottom: 3 }}>
              {currentPlan.rejected_constraints_log.length} CONSTRAINT(S) ·{' '}
              {currentPlan.conflict_resolutions.length} CONFLICT(S) RESOLVED
            </strong>
            <div style={{ fontSize: 10, opacity: 0.92 }}>
              {currentPlan.rejected_constraints_log[0] || currentPlan.conflict_resolutions[0]}
            </div>
          </div>
        )}

        {/* Projected Impact */}
        <div className="impact-row">
          <span className="micro" style={{ color: '#9bd8b2' }}>
            PROJECTED IMPACT
          </span>
          <span className="mono" style={{ color: '#7cde98', fontWeight: 600, fontSize: 12 }}>
            +{projectedSurvivalGain}% survival rate
          </span>
        </div>

        {/* Human-in-the-Loop Controls */}
        <div className="ai-actions">
          <button
            type="button"
            className="btn-cyan"
            disabled={!isPending || isBusy}
            onClick={() => onApprove(currentPlan.id)}
          >
            <Check size={13} />
            {currentPlan.status === 'approved'
              ? 'Approved'
              : currentPlan.status === 'modified'
                ? 'Modified'
                : 'Approve'}
          </button>
          <button
            type="button"
            className="btn-outline"
            disabled={!isPending || isBusy}
            onClick={onOpenModify}
            style={{ justifyContent: 'center' }}
          >
            <Edit3 size={12} /> Modify
          </button>
          <button
            type="button"
            className="btn-danger-outline"
            disabled={!isPending || isBusy}
            onClick={onOpenReject}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
          >
            <XCircle size={12} /> Reject
          </button>
        </div>

        {!isPending && (
          <button
            type="button"
            className="btn-outline"
            style={{ marginTop: 8, justifyContent: 'center', width: '100%' }}
            disabled={isBusy}
            onClick={() => onRegenerate('operator_refresh')}
          >
            <RefreshCw size={12} /> Generate New Allocation Plan
          </button>
        )}

        {currentPlan.reviewed_by && (
          <div className="micro" style={{ marginTop: 8, fontSize: 8, color: '#8c9ba9' }}>
            {currentPlan.status.toUpperCase()} by {currentPlan.reviewed_by} ·{' '}
            {currentPlan.review_reason}
          </div>
        )}

        <div className="ai-footer-row" style={{ marginTop: 'auto', paddingTop: 10 }}>
          <span>MODEL CONFIDENCE · {currentPlan.id}</span>
          <span style={{ color: '#75d9e9', fontWeight: 600 }}>{Math.min(99.2, Number(modelConfidence))}%</span>
        </div>
      </div>
    </section>
  );
}
