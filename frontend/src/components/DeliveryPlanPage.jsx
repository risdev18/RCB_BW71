import { Check, Edit3, RefreshCw, Truck, XCircle } from 'lucide-react';
import { RESOURCE_UNITS } from '../config/env';
import { FleetPanel, ResourceDeliveryPanel } from './FleetDeliveryPanels';
import { InventoryPanel } from './InventoryPanel';

export function DeliveryPlanPage({
  currentPlan,
  previousPlan,
  depot,
  vehicles,
  routes,
  isBusy,
  onMakePlan,
  onApprove,
  onOpenModify,
  onOpenReject,
  onAdvanceDelivery,
}) {
  const allocations = currentPlan?.allocations || [];
  const isEmpty = !currentPlan || allocations.length === 0;
  const isPending = currentPlan?.status === 'pending_approval';
  const fcfs = currentPlan?.fcfs_comparison;

  const statusText = !currentPlan
    ? 'No plan made yet'
    : currentPlan.status === 'pending_approval'
      ? 'Waiting for human approval'
      : currentPlan.status === 'approved'
        ? 'Approved — Ready to deliver'
        : currentPlan.status === 'modified'
          ? 'Changed & Approved'
          : currentPlan.status === 'rejected'
            ? 'Rejected'
            : 'Replaced by newer plan';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Top Action & Approval Card */}
      <section className="panel">
        <div className="panel-head" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ fontSize: 16 }}>Delivery Plan</h3>
            <div style={{ fontSize: 12, color: '#475569' }}>
              Status: <strong>{statusText}</strong>
              {currentPlan && !isEmpty && (
                <> · Reaching {currentPlan.metrics.overall_fulfillment_pct}% of village needs</>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-outline"
              disabled={isBusy}
              onClick={() => onMakePlan('manual_plan')}
            >
              <RefreshCw size={13} /> Make AI Plan
            </button>
            <button
              type="button"
              className="btn-primary"
              style={{ background: '#16A34A', borderColor: '#16A34A' }}
              disabled={!isPending || isEmpty || isBusy}
              onClick={() => onApprove(currentPlan.id)}
            >
              <Check size={14} /> Approve
            </button>
            <button
              type="button"
              className="btn-outline"
              disabled={!isPending || isEmpty || isBusy}
              onClick={onOpenModify}
            >
              <Edit3 size={13} /> Change
            </button>
            <button
              type="button"
              className="btn-danger-outline"
              disabled={!isPending || isBusy}
              onClick={onOpenReject}
            >
              <XCircle size={13} /> Reject
            </button>
          </div>
        </div>

        <div className="panel-body">
          {previousPlan && currentPlan && previousPlan.id !== currentPlan.id && (
            <div
              style={{
                marginBottom: 12,
                padding: '10px 12px',
                borderRadius: 8,
                background: '#EFF6FF',
                border: '1px solid #BFDBFE',
                fontSize: 12.5,
                color: '#1E3A8A',
              }}
            >
              <strong>Updated plan after change:</strong> Old plan met{' '}
              <strong>{previousPlan.metrics.overall_fulfillment_pct}%</strong> of needs ({previousPlan.allocations.length} deliveries).
              New plan meets <strong>{currentPlan.metrics.overall_fulfillment_pct}%</strong> ({allocations.length} deliveries).
            </div>
          )}

          {isEmpty ? (
            <div
              style={{
                padding: 16,
                borderRadius: 8,
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#7F1D1D',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>
                No deliveries could be planned (0 items).
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, lineHeight: 1.6 }}>
                {(currentPlan?.empty_plan_diagnostics || ['Click "Make AI Plan" to generate a plan.']).map(
                  (msg, idx) => (
                    <li key={idx}>{msg}</li>
                  )
                )}
              </ul>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="sector-table">
                <thead>
                  <tr>
                    <th>Village</th>
                    <th>Send</th>
                    <th>Vehicle</th>
                    <th>ETA</th>
                    <th>Why</th>
                  </tr>
                </thead>
                <tbody>
                  {allocations.map((a) => (
                    <tr key={a.id}>
                      <td style={{ fontWeight: 600, color: '#0F172A' }}>{a.sector_name}</td>
                      <td className="mono" style={{ fontWeight: 600, color: '#2563EB' }}>
                        {a.amount} {RESOURCE_UNITS[a.resource]}{' '}
                        <span style={{ color: '#475569', fontWeight: 400 }}>
                          ({a.resource === 'power' ? 'electricity' : a.resource})
                        </span>
                      </td>
                      <td className="mono">{a.vehicle_id}</td>
                      <td className="mono">{a.estimated_eta_min} min</td>
                      <td style={{ fontSize: 12, color: '#334155', maxWidth: 420 }}>{a.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {currentPlan?.conflict_resolutions?.length > 0 && (
            <div style={{ marginTop: 12, padding: '10px 12px', background: '#FFF7ED', border: '1px solid #FED7AA', borderRadius: 8, fontSize: 12, color: '#9A3412' }}>
              <strong>Fairness check:</strong> {currentPlan.conflict_resolutions.join(' · ')}
            </div>
          )}
        </div>
      </section>

      {/* AI vs First-Come-First-Served Comparison */}
      {fcfs && !isEmpty && (
        <section className="panel">
          <div className="panel-head">
            <h3>AI Plan vs. First-Come-First-Served (Same Supplies &amp; Roads)</h3>
            <span className="micro">HONEST COMPARISON</span>
          </div>
          <div className="panel-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
              <div style={{ padding: 14, borderRadius: 8, background: '#F0FDF4', border: '1px solid #BBF7D0' }}>
                <div style={{ fontSize: 12, color: '#166534', fontWeight: 600 }}>People Reached</div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 700, color: '#14532D', marginTop: 4 }}>
                  {fcfs.ai_people_reached.toLocaleString()}
                </div>
                <div style={{ fontSize: 11.5, color: '#475569' }}>
                  First-come baseline: {fcfs.fcfs_people_reached.toLocaleString()}
                </div>
              </div>

              <div style={{ padding: 14, borderRadius: 8, background: '#EFF6FF', border: '1px solid #BFDBFE' }}>
                <div style={{ fontSize: 12, color: '#1E40AF', fontWeight: 600 }}>Urgent Villages Helped</div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 700, color: '#1E3A8A', marginTop: 4 }}>
                  {fcfs.ai_critical_needs_met} villages
                </div>
                <div style={{ fontSize: 11.5, color: '#475569' }}>
                  First-come baseline: {fcfs.fcfs_critical_needs_met} villages
                </div>
              </div>

              <div style={{ padding: 14, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: 12, color: '#334155', fontWeight: 600 }}>Unmet Need Remaining</div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>
                  {fcfs.ai_unmet_need.toLocaleString()} units
                </div>
                <div style={{ fontSize: 11.5, color: '#475569' }}>
                  First-come baseline: {fcfs.fcfs_unmet_need.toLocaleString()} units
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Delivery Tracking + Vehicles + Supplies */}
      <div className="lower-grid">
        <ResourceDeliveryPanel
          currentPlan={currentPlan}
          routes={routes}
          onAdvanceDelivery={onAdvanceDelivery}
          isBusy={isBusy}
        />
        <FleetPanel vehicles={vehicles} routes={routes} />
      </div>

      <InventoryPanel depot={depot} currentPlan={currentPlan} />
    </div>
  );
}
