import { ArrowRight } from 'lucide-react';
import { RESOURCE_UNITS } from '../config/env';

export function FleetPanel({ vehicles, routes }) {
  const readyCount = vehicles.filter((v) => v.status === 'idle').length;
  const openRoutes = routes.filter((r) => !r.blocked).length;
  const blockedRoutes = routes.filter((r) => r.blocked).length;

  return (
    <section className="panel" id="section-fleet" aria-label="Fleet and Logistics">
      <div className="panel-head">
        <h3>Fleet &amp; logistics</h3>
        <span className="micro">{vehicles.length} VEHICLES</span>
      </div>
      <div className="panel-body">
        <div className="fleet-kpi">
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span className="fleet-kpi-num">{String(readyCount).padStart(2, '0')}</span>
            <span style={{ color: '#8c9ba9', fontSize: 11 }}>vehicles ready</span>
          </div>
          <span className={`pill ${readyCount > 0 ? 'normal' : 'warning'}`}>
            {readyCount > 0 ? 'READY' : 'DEPLOYED'}
          </span>
        </div>

        <div className="fleet-segments" aria-label="Vehicle readiness bars">
          {vehicles.map((v) => (
            <div
              key={v.id}
              className={`fleet-seg ${
                v.status === 'idle'
                  ? 'ready'
                  : v.status === 'in_transit'
                    ? 'transit'
                    : v.status === 'assigned'
                      ? 'assigned'
                      : ''
              }`}
              title={`${v.id} · ${v.name} · ${v.status.toUpperCase()} (${v.remaining_range_km} km left)`}
            />
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {vehicles.map((v) => (
            <div
              key={v.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: 10.5,
                padding: '3px 0',
                borderBottom: '1px solid rgba(35,51,66,0.45)',
              }}
            >
              <span style={{ color: '#dce4ec' }}>
                <strong className="mono" style={{ color: '#75d9e9', marginRight: 6 }}>
                  {v.id}
                </strong>
                {v.name.replace(/Alpha|Bravo|Charlie|Delta/, '').trim()}
              </span>
              <span className="mono" style={{ fontSize: 9, color: '#8c9ba9' }}>
                {v.used_capacity_units}/{v.max_capacity_units}u · {v.remaining_range_km}km ·{' '}
                <span
                  style={{
                    color:
                      v.status === 'idle'
                        ? '#7cde98'
                        : v.status === 'in_transit'
                          ? '#e5b65e'
                          : v.status === 'out_of_range'
                            ? '#f47573'
                            : '#75d9e9',
                  }}
                >
                  {v.status.replace('_', ' ').toUpperCase()}
                </span>
              </span>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: 10,
            paddingTop: 8,
            borderTop: '1px solid #1f2e3b',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 10.5,
          }}
        >
          <span style={{ color: '#8c9ba9' }}>Active delivery routes</span>
          <span className="mono" style={{ color: '#75d9e9' }}>
            {String(openRoutes).padStart(2, '0')} open
            {blockedRoutes > 0 ? (
              <span style={{ color: '#f47573' }}> · {blockedRoutes} blocked</span>
            ) : null}
          </span>
        </div>
      </div>
    </section>
  );
}

export function ResourceDeliveryPanel({ currentPlan, onAdvanceDelivery, isBusy }) {
  const allocations = currentPlan?.allocations || [];

  const totals = {
    allocated: 0,
    in_transit: 0,
    delivered: 0,
  };
  allocations.forEach((a) => {
    totals[a.delivery_status] = (totals[a.delivery_status] || 0) + a.amount;
  });

  const grandTotal = Math.max(1, totals.allocated + totals.in_transit + totals.delivered);
  const allocPct = Math.round((totals.allocated / grandTotal) * 100);
  const transitPct = Math.round((totals.in_transit / grandTotal) * 100);
  const deliveredPct = Math.max(0, 100 - allocPct - transitPct);

  const actionable = allocations.filter((a) => a.delivery_status !== 'delivered').slice(0, 3);
  const canAdvance =
    currentPlan && (currentPlan.status === 'approved' || currentPlan.status === 'modified');

  return (
    <section className="panel" aria-label="Resource Delivery Status">
      <div className="panel-head">
        <h3>Resource delivery</h3>
        <span className="micro">CURRENT PLAN</span>
      </div>
      <div className="panel-body">
        <div className="delivery-metrics">
          <div>
            <div className="micro" style={{ fontSize: 8, color: '#75d9e9' }}>
              ● ALLOCATED
            </div>
            <div className="mono" style={{ fontSize: 13, color: '#f0f5f7', marginTop: 2 }}>
              {totals.allocated.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="micro" style={{ fontSize: 8, color: '#e5b65e' }}>
              ● IN TRANSIT
            </div>
            <div className="mono" style={{ fontSize: 13, color: '#f0f5f7', marginTop: 2 }}>
              {totals.in_transit.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="micro" style={{ fontSize: 8, color: '#7cde98' }}>
              ● DELIVERED
            </div>
            <div className="mono" style={{ fontSize: 13, color: '#f0f5f7', marginTop: 2 }}>
              {totals.delivered.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="flow-track" aria-label="Delivery progress bar">
          <div className="flow-seg-alloc" style={{ width: `${allocPct}%` }} />
          <div className="flow-seg-transit" style={{ width: `${transitPct}%` }} />
          <div className="flow-seg-delivered" style={{ width: `${deliveredPct}%` }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {actionable.length === 0 ? (
            <div style={{ fontSize: 10.5, color: '#7cde98', padding: '6px 0' }}>
              All deliveries in this plan are complete.
            </div>
          ) : (
            actionable.map((a) => (
              <div
                key={a.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  padding: '5px 7px',
                  background: 'rgba(13,24,34,0.75)',
                  border: '1px solid #223342',
                  borderRadius: 3,
                  fontSize: 10,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <span className="mono" style={{ color: '#75d9e9', marginRight: 5 }}>
                    {a.sector}
                  </span>
                  <span style={{ color: '#dce4ec' }}>
                    {a.amount} {RESOURCE_UNITS[a.resource]} {a.resource}
                  </span>
                  <div className="micro" style={{ fontSize: 7.5 }}>
                    {a.vehicle_id} · {a.delivery_status.replace('_', ' ')}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '3px 7px', fontSize: 9.5 }}
                  disabled={!canAdvance || isBusy}
                  onClick={() => onAdvanceDelivery(a.id)}
                  title={
                    canAdvance
                      ? 'Advance delivery state'
                      : 'Approve or modify plan first to dispatch deliveries'
                  }
                >
                  {a.delivery_status === 'allocated' ? 'Dispatch' : 'Deliver'}
                  <ArrowRight size={10} />
                </button>
              </div>
            ))
          )}
        </div>
        {!canAdvance && actionable.length > 0 && (
          <div className="micro" style={{ marginTop: 8, fontSize: 8, color: '#e5b65e' }}>
            Approve AI plan to enable convoy dispatch controls.
          </div>
        )}
      </div>
    </section>
  );
}
