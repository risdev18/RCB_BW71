import { useState } from 'react';
import { Check, CheckCircle2, Edit3, RefreshCw, Truck, XCircle } from 'lucide-react';
import { RESOURCE_UNITS } from '../config/env';
import { InventoryPanel } from './InventoryPanel';
import { FleetPanel } from './FleetDeliveryPanels';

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
  onDispatchAll,
  onDeliverAll,
}) {
  const [showFairDetails, setShowFairDetails] = useState(false);

  const allocations = currentPlan?.allocations || [];
  const isEmpty = !currentPlan || allocations.length === 0;
  const isPending = currentPlan?.status === 'pending_approval';
  const isApproved = currentPlan?.status === 'approved' || currentPlan?.status === 'modified';
  const fcfs = currentPlan?.fcfs_comparison;

  // Group allocations into ONE row per village
  const villageRows = Object.values(
    allocations.reduce((acc, item) => {
      if (!acc[item.sector]) {
        acc[item.sector] = {
          sector: item.sector,
          sector_name: item.sector_name,
          medical: 0,
          water: 0,
          power: 0,
          vehicles: new Set(),
          eta: item.estimated_eta_min,
          why: item.reason,
          statuses: new Set(),
        };
      }
      acc[item.sector][item.resource] += item.amount;
      acc[item.sector].vehicles.add(item.vehicle_id);
      acc[item.sector].eta = Math.min(acc[item.sector].eta, item.estimated_eta_min);
      acc[item.sector].statuses.add(item.delivery_status);
      return acc;
    }, {})
  );

  const hasWaiting = allocations.some((a) => a.delivery_status === 'allocated');
  const hasInTransit = allocations.some((a) => a.delivery_status === 'in_transit');
  const allDelivered = allocations.length > 0 && allocations.every((a) => a.delivery_status === 'delivered');

  const statusText = !currentPlan
    ? 'No plan yet'
    : isPending
      ? 'Waiting for approval'
      : allDelivered
        ? 'Delivered — Help arrived!'
        : hasInTransit
          ? 'On the way'
          : isApproved
            ? 'Approved'
            : currentPlan.status === 'rejected'
              ? 'Rejected'
              : 'Replaced by newer plan';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Main Plan Card */}
      <section className="panel">
        <div className="panel-head" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ fontSize: 16 }}>Delivery Plan</h3>
            <div style={{ fontSize: 12.5, color: '#4B5D52' }}>
              Status: <strong style={{ color: allDelivered ? '#15803D' : '#112D1E' }}>{statusText}</strong>
              {currentPlan && !isEmpty && <> · {currentPlan.metrics.overall_fulfillment_pct}% needs met</>}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn-outline" disabled={isBusy} onClick={() => onMakePlan('manual_plan')}>
              <RefreshCw size={13} /> Make AI Plan
            </button>
            <button
              type="button"
              className="btn-primary"
              style={{ background: '#22C55E', borderColor: '#22C55E' }}
              disabled={!isPending || isEmpty || isBusy}
              onClick={() => onApprove(currentPlan.id)}
            >
              <Check size={14} /> Approve
            </button>
            <button type="button" className="btn-outline" disabled={!isPending || isEmpty || isBusy} onClick={onOpenModify}>
              <Edit3 size={13} /> Change
            </button>
            <button type="button" className="btn-danger-outline" disabled={!isPending || isBusy} onClick={onOpenReject}>
              <XCircle size={13} /> Reject
            </button>
            {isApproved && hasWaiting && (
              <button type="button" className="btn-primary" disabled={isBusy} onClick={() => onDispatchAll(currentPlan.id)}>
                <Truck size={14} /> Dispatch All
              </button>
            )}
            {isApproved && (hasWaiting || hasInTransit) && (
              <button
                type="button"
                className="btn-primary"
                style={{ background: '#16A34A', borderColor: '#16A34A' }}
                disabled={isBusy}
                onClick={() => onDeliverAll(currentPlan.id)}
              >
                <CheckCircle2 size={14} /> Mark All Delivered
              </button>
            )}
          </div>
        </div>

        <div className="panel-body">
          {allDelivered && (
            <div style={{ marginBottom: 12, padding: 14, borderRadius: 8, background: 'rgba(34,197,94,0.16)', border: '1px solid #22C55E', color: '#86EFAC', fontWeight: 600 }}>
              Help arrived! Supplies delivered to {villageRows.length} villages, reaching {fcfs?.ai_people_reached?.toLocaleString() || '72,900'} people. Vehicles have returned and refueled.
            </div>
          )}

          {previousPlan && currentPlan && previousPlan.id !== currentPlan.id && (
            <div style={{ marginBottom: 12, padding: '10px 12px', borderRadius: 8, background: 'rgba(59,130,246,0.14)', border: '1px solid rgba(59,130,246,0.4)', fontSize: 12.5, color: '#BFDBFE' }}>
              <strong>Plan updated:</strong> Previous plan met <strong>{previousPlan.metrics.overall_fulfillment_pct}%</strong> of needs. New plan meets <strong>{currentPlan.metrics.overall_fulfillment_pct}%</strong>.
            </div>
          )}

          {isEmpty ? (
            <div style={{ padding: 16, borderRadius: 8, background: 'rgba(239,68,68,0.14)', border: '1px solid #EF4444', color: '#FCA5A5' }}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>No deliveries could be planned (0 items).</div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, lineHeight: 1.6 }}>
                {(currentPlan?.empty_plan_diagnostics || ['Click "Make AI Plan" to generate a plan.']).map((msg, idx) => (
                  <li key={idx}>{msg}</li>
                ))}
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
                    <th>Status</th>
                    <th>Why</th>
                  </tr>
                </thead>
                <tbody>
                  {villageRows.map((row) => {
                    const sendParts = [];
                    if (row.medical > 0) sendParts.push(`${row.medical} ${RESOURCE_UNITS.medical} med`);
                    if (row.water > 0) sendParts.push(`${row.water} L water`);
                    if (row.power > 0) sendParts.push(`${row.power} kWh power`);
                    const rowStatus = row.statuses.has('delivered')
                      ? 'Delivered'
                      : row.statuses.has('in_transit')
                        ? 'On the way'
                        : isApproved
                          ? 'Approved'
                          : 'Waiting for approval';

                    return (
                      <tr key={row.sector}>
                        <td style={{ fontWeight: 700 }}>{row.sector_name}</td>
                        <td className="mono" style={{ color: '#15803D', fontWeight: 600 }}>{sendParts.join(' · ')}</td>
                        <td className="mono">{Array.from(row.vehicles).join(', ')}</td>
                        <td className="mono">{row.eta} min</td>
                        <td>
                          <span className={`pill ${rowStatus === 'Delivered' ? 'normal' : rowStatus === 'On the way' ? 'warning' : 'cyan'}`}>
                            {rowStatus}
                          </span>
                        </td>
                        <td style={{ fontSize: 12, color: '#4B5D52', maxWidth: 380 }}>{row.why}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* One-sentence fairness summary + Show details */}
          {currentPlan?.conflict_resolutions?.length > 0 && (
            <div style={{ marginTop: 12, padding: '10px 12px', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.4)', borderRadius: 8, fontSize: 12, color: '#FDE68A' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <span><strong>Fair sharing:</strong> AI shared scarce supplies across urgent villages first, then used leftover stock.</span>
                <button type="button" className="btn-outline" style={{ padding: '3px 8px', fontSize: 11 }} onClick={() => setShowFairDetails((v) => !v)}>
                  {showFairDetails ? 'Hide details' : 'Show details'}
                </button>
              </div>
              {showFairDetails && (
                <ul style={{ margin: '8px 0 0 18px', padding: 0, fontSize: 11.5 }}>
                  {currentPlan.conflict_resolutions.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Not Served Yet Box */}
          {currentPlan?.unserved_urgent_villages?.length > 0 && (
            <div style={{ marginTop: 12, padding: '12px 14px', background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.45)', borderRadius: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: '#FCA5A5', marginBottom: 4 }}>Not served yet:</div>
              {currentPlan.unserved_urgent_villages.map((u) => (
                <div key={u.sector_id} style={{ fontSize: 12, color: '#FECACA', marginTop: 3 }}>
                  <strong>{u.sector_name}:</strong> {u.reason} <em>Next: {u.next_action}</em>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* AI vs First-Come-First-Served Comparison (separate Med/Water/Power) */}
      {fcfs && !isEmpty && (
        <section className="panel">
          <div className="panel-head">
            <h3>AI Plan vs. First-Come-First-Served</h3>
            <span className="micro">SAME STOCK &amp; ROADS</span>
          </div>
          <div className="panel-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
              <div style={{ padding: 12, borderRadius: 8, background: 'rgba(22,163,74,0.1)', border: '1px solid rgba(22,163,74,0.35)' }}>
                <div style={{ fontSize: 11.5, color: '#15803D', fontWeight: 600 }}>People Reached</div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 700, color: '#112D1E' }}>{fcfs.ai_people_reached.toLocaleString()}</div>
                <div style={{ fontSize: 11, color: '#4B5D52' }}>First-come: {fcfs.fcfs_people_reached.toLocaleString()}</div>
              </div>
              <div style={{ padding: 12, borderRadius: 8, background: '#FAF9F5', border: '1px solid #DCD9CC' }}>
                <div style={{ fontSize: 11.5, color: '#112D1E', fontWeight: 600 }}>Medicine Sent</div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 700, color: '#112D1E' }}>{fcfs.ai_med_kits} kits</div>
                <div style={{ fontSize: 11, color: '#4B5D52' }}>Unmet: {fcfs.ai_unmet_med} kits (FCFS: {fcfs.fcfs_unmet_med})</div>
              </div>
              <div style={{ padding: 12, borderRadius: 8, background: '#FAF9F5', border: '1px solid #DCD9CC' }}>
                <div style={{ fontSize: 11.5, color: '#112D1E', fontWeight: 600 }}>Water Sent</div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 700, color: '#112D1E' }}>{fcfs.ai_water_l} L</div>
                <div style={{ fontSize: 11, color: '#4B5D52' }}>Unmet: {fcfs.ai_unmet_water} L (FCFS: {fcfs.fcfs_unmet_water})</div>
              </div>
              <div style={{ padding: 12, borderRadius: 8, background: '#FAF9F5', border: '1px solid #DCD9CC' }}>
                <div style={{ fontSize: 11.5, color: '#112D1E', fontWeight: 600 }}>Electricity Sent</div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 700, color: '#112D1E' }}>{fcfs.ai_power_kwh} kWh</div>
                <div style={{ fontSize: 11, color: '#4B5D52' }}>Unmet: {fcfs.ai_unmet_power} kWh (FCFS: {fcfs.fcfs_unmet_power})</div>
              </div>
            </div>
            {(fcfs.ai_people_reached < fcfs.fcfs_people_reached ||
              fcfs.ai_unmet_med > fcfs.fcfs_unmet_med ||
              fcfs.ai_unmet_water > fcfs.fcfs_unmet_water ||
              fcfs.ai_unmet_power > fcfs.fcfs_unmet_power) && (
              <div style={{ marginTop: 10, fontSize: 12, color: '#4B5D52' }}>
                <strong>Honest trade-off:</strong> AI reserves fast vehicle space for urgent medical and high-vulnerability villages first, rather than spreading thin across lower-priority villages.
              </div>
            )}
          </div>
        </section>
      )}

      <div className="lower-grid">
        <InventoryPanel depot={depot} currentPlan={currentPlan} />
        <FleetPanel vehicles={vehicles} routes={routes} />
      </div>
    </div>
  );
}
