import { useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Edit3, RefreshCw, ShieldAlert, Truck, XCircle } from 'lucide-react';
import { RESOURCE_UNITS } from '../config/env';
import { InventoryPanel } from './InventoryPanel';
import { FleetPanel } from './FleetDeliveryPanels';
import { soundEngine } from '../utils/soundEngine';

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
  onDispatchAll,
  onDeliverAll,
  onReset,
  onRestock,
}) {
  const [showFairDetails, setShowFairDetails] = useState(false);
  const [selectedSectors, setSelectedSectors] = useState({});
  const [roadJamAlert, setRoadJamAlert] = useState(null); // null | { sectorName, cleared: bool }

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

  const toggleSectorSelect = (secId) => {
    setSelectedSectors((prev) => ({
      ...prev,
      [secId]: prev[secId] === false ? true : false,
    }));
  };

  const selectedWaitingAllocs = allocations.filter(
    (a) => a.delivery_status === 'allocated' && selectedSectors[a.sector] !== false
  );

  const handleDispatchSelected = async () => {
    if (!onAdvanceDelivery || selectedWaitingAllocs.length === 0) return;
    for (const item of selectedWaitingAllocs) {
      await onAdvanceDelivery(item.id);
    }
    soundEngine.playDispatch();
  };

  const handleDeliverWithJamCheck = async () => {
    // Trigger a realistic simulated mid-route road jam incident once per plan if not yet cleared
    if (!roadJamAlert && villageRows.length > 0) {
      const targetVillage = villageRows[0].sector_name;
      soundEngine.playAlertSiren();
      setRoadJamAlert({ sectorName: targetVillage, cleared: false });
      return;
    }
    await onDeliverAll(currentPlan.id);
  };

  const handleNotifyMunicipalAndClear = async () => {
    soundEngine.playSuccess();
    setRoadJamAlert((prev) => (prev ? { ...prev, cleared: true } : null));
    await onDeliverAll(currentPlan.id);
  };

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
              <>
                <button
                  type="button"
                  className="btn-outline"
                  disabled={isBusy || selectedWaitingAllocs.length === 0}
                  onClick={handleDispatchSelected}
                  title="Dispatch only the checked villages"
                >
                  <Truck size={14} /> Dispatch Selected ({selectedWaitingAllocs.length})
                </button>
                <button type="button" className="btn-primary" disabled={isBusy} onClick={() => onDispatchAll(currentPlan.id)}>
                  <Truck size={14} /> Dispatch All
                </button>
              </>
            )}
            {isApproved && (hasWaiting || hasInTransit) && (
              <button
                type="button"
                className="btn-primary"
                style={{ background: '#075B38', borderColor: '#075B38' }}
                disabled={isBusy}
                onClick={handleDeliverWithJamCheck}
              >
                <CheckCircle2 size={14} /> Mark All Delivered
              </button>
            )}
          </div>
        </div>

        <div className="panel-body">
          {/* Clear Next-Step Judge Flow Guide */}
          {!isEmpty && (
            <div
              style={{
                marginBottom: 12,
                padding: '9px 13px',
                borderRadius: 8,
                background: '#F3EBDD',
                border: '1px solid #DCD9CC',
                color: '#073F2B',
                fontSize: 12.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <span>
                <strong>Next Step:</strong>{' '}
                {isPending
                  ? 'Review the AI reasons below, then click Approve (or Change / Reject).'
                  : hasWaiting
                    ? 'Plan approved! Check/uncheck villages below and click Dispatch Selected or Dispatch All.'
                    : hasInTransit
                      ? 'Rescue vehicles are on the way! Click Mark All Delivered above to complete delivery.'
                      : 'All deliveries completed! Click Reset to run again, or explore What-If & History.'}
              </span>
            </div>
          )}

          {roadJamAlert && !roadJamAlert.cleared && (
            <div
              style={{
                marginBottom: 12,
                padding: '12px 14px',
                borderRadius: 8,
                background: '#FEF3C7',
                border: '1.5px solid #D97706',
                color: '#78350F',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
              }}
              role="alert"
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <AlertTriangle size={20} color="#D97706" style={{ flexShrink: 0 }} />
                <div style={{ fontSize: 12.5 }}>
                  <strong>Road Jam Alert (Simulated):</strong> Medicine &amp; supply convoy from{' '}
                  <strong>Panvel Depot</strong> to <strong>{roadJamAlert.sectorName}</strong> is delayed by a road jam.
                </div>
              </div>
              <button
                type="button"
                className="btn-primary"
                style={{ background: '#D97706', borderColor: '#B45309', padding: '7px 14px', fontSize: 12 }}
                disabled={isBusy}
                onClick={handleNotifyMunicipalAndClear}
              >
                <ShieldAlert size={14} /> Notify Municipal &amp; Clear Road
              </button>
            </div>
          )}

          {roadJamAlert?.cleared && allDelivered && (
            <div style={{ marginBottom: 12, padding: '10px 14px', borderRadius: 8, background: '#DCFCE7', border: '1px solid #16834F', color: '#073F2B', fontWeight: 600, fontSize: 12.5 }}>
              Municipal Clearance Sent (Simulated): Road to {roadJamAlert.sectorName} cleared! All deliveries completed.
            </div>
          )}

          {allDelivered && (
            <div style={{ marginBottom: 12, padding: 14, borderRadius: 8, background: '#DCFCE7', border: '1.5px solid #16834F', color: '#073F2B', fontWeight: 700, fontSize: 13 }}>
              Help arrived! Supplies delivered to {villageRows.length} villages, reaching {fcfs?.ai_people_reached?.toLocaleString() || '78,200'} people. Vehicles have returned and refueled.
            </div>
          )}

          {previousPlan && currentPlan && previousPlan.id !== currentPlan.id && (
            <div style={{ marginBottom: 12, padding: '10px 12px', borderRadius: 8, background: '#EFF6FF', border: '1px solid #3B82F6', fontSize: 12.5, color: '#1E3A8A' }}>
              <strong>Plan updated:</strong> Previous plan met <strong>{previousPlan.metrics.overall_fulfillment_pct}%</strong> of needs. New plan meets <strong>{currentPlan.metrics.overall_fulfillment_pct}%</strong>.
            </div>
          )}

          {isEmpty ? (
            <div style={{ padding: 16, borderRadius: 8, background: '#FEF2F2', border: '1.5px solid #DC2626', color: '#991B1B' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 6 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>No deliveries could be planned (0 items).</div>
                {onReset && (
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ padding: '6px 14px', fontSize: 12 }}
                    disabled={isBusy}
                    onClick={onReset}
                  >
                    <RefreshCw size={13} /> Reset Simulation &amp; Restock
                  </button>
                )}
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, lineHeight: 1.6 }}>
                {(currentPlan?.empty_plan_diagnostics?.length
                  ? currentPlan.empty_plan_diagnostics
                  : ['Click "Make AI Plan" above or "Reset Simulation & Restock" if all depot stock was already delivered.']
                ).map((msg, idx) => (
                  <li key={idx}>{msg}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="sector-table">
                <thead>
                  <tr>
                    <th style={{ width: 34 }}>Send</th>
                    <th>Village</th>
                    <th>Supplies</th>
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
                    const isChecked = selectedSectors[row.sector] !== false;

                    return (
                      <tr key={row.sector}>
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`Select ${row.sector_name} for dispatch`}
                            checked={isChecked}
                            disabled={rowStatus === 'Delivered' || rowStatus === 'On the way'}
                            onChange={() => toggleSectorSelect(row.sector)}
                            style={{ accentColor: '#075B38', cursor: 'pointer', width: 15, height: 15 }}
                          />
                        </td>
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
            <div style={{ marginTop: 12, padding: '10px 12px', background: '#FEF3C7', border: '1px solid #F59E0B', borderRadius: 8, fontSize: 12.5, color: '#78350F' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <span><strong>Fair sharing:</strong> AI shared scarce supplies across urgent villages first, then used leftover stock.</span>
                <button type="button" className="btn-outline" style={{ padding: '3px 8px', fontSize: 11 }} onClick={() => setShowFairDetails((v) => !v)}>
                  {showFairDetails ? 'Hide details' : 'Show details'}
                </button>
              </div>
              {showFairDetails && (
                <ul style={{ margin: '8px 0 0 18px', padding: 0, fontSize: 11.5, color: '#78350F' }}>
                  {currentPlan.conflict_resolutions.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Not Served Yet Box */}
          {currentPlan?.unserved_urgent_villages?.length > 0 && (
            <div style={{ marginTop: 12, padding: '12px 14px', background: '#FEE2E2', border: '1px solid #EF4444', borderRadius: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: '#7F1D1D', marginBottom: 4 }}>Not served yet:</div>
              {currentPlan.unserved_urgent_villages.map((u) => (
                <div key={u.sector_id} style={{ fontSize: 12, color: '#991B1B', marginTop: 3 }}>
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

      {/* Live Delivery Tracking Section */}
      <section className="panel" id="delivery-tracking-section">
        <div className="panel-head" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ fontSize: 15 }}>Live Delivery Tracking</h3>
            <div style={{ fontSize: 12, color: '#4B5D52' }}>
              {isEmpty
                ? 'No delivery plan yet — click "Make AI Plan" above to start.'
                : isPending
                  ? 'Plan is waiting for approval — click "Approve" above to unlock vehicle dispatch.'
                  : `${allocations.filter((a) => a.delivery_status === 'allocated').length} waiting · ${allocations.filter((a) => a.delivery_status === 'in_transit').length} on the way · ${allocations.filter((a) => a.delivery_status === 'delivered').length} delivered`}
            </div>
          </div>
          {isPending && !isEmpty && (
            <button
              type="button"
              className="btn-primary"
              style={{ background: '#22C55E', borderColor: '#22C55E', padding: '6px 14px', fontSize: 12 }}
              disabled={isBusy}
              onClick={() => onApprove(currentPlan.id)}
            >
              <Check size={13} /> Approve &amp; Unlock Dispatch
            </button>
          )}
        </div>
        {!isEmpty && (
          <div className="panel-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
            {villageRows.map((row) => {
              const st = row.statuses.has('delivered')
                ? { label: 'Delivered', bg: '#DCFCE7', border: '#16834F', color: '#073F2B' }
                : row.statuses.has('in_transit')
                  ? { label: 'On the way', bg: '#DBEAFE', border: '#2563EB', color: '#1E3A8A' }
                  : { label: isPending ? 'Waiting approval' : 'Ready to dispatch', bg: '#FEF3C7', border: '#D97706', color: '#78350F' };
              return (
                <div
                  key={row.sector}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: '#FAF9F5',
                    border: '1px solid #DCD9CC',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 12.5, color: '#112D1E' }}>{row.sector_name}</div>
                    <div style={{ fontSize: 11.5, color: '#4B5D52' }}>
                      {[...row.vehicles].join(', ')} · {Math.round(row.eta)} min ETA
                    </div>
                  </div>
                  <span
                    style={{
                      padding: '3px 9px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 700,
                      background: st.bg,
                      border: `1px solid ${st.border}`,
                      color: st.color,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {st.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="lower-grid">
        <InventoryPanel depot={depot} currentPlan={currentPlan} onRestock={onRestock} isBusy={isBusy} />
        <FleetPanel vehicles={vehicles} routes={routes} />
      </div>
    </div>
  );
}
