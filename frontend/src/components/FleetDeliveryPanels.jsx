import { ArrowRight, Truck } from 'lucide-react';
import { RESOURCE_UNITS } from '../config/env';

export function FleetPanel({ vehicles, routes }) {
  const blockedRoutes = routes.filter((r) => r.blocked).length;

  return (
    <section className="panel" id="section-fleet" aria-label="Rescue Vehicles">
      <div className="panel-head">
        <h3>
          <Truck size={14} color="#2563EB" />
          Rescue Vehicles ({vehicles.length})
        </h3>
        <span className="micro">
          {blockedRoutes > 0 ? `${blockedRoutes} ROAD(S) BLOCKED` : 'ALL ROADS OPEN'}
        </span>
      </div>

      <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {vehicles.map((v) => {
          const capPct = Math.round((v.used_capacity_units / Math.max(1, v.max_capacity_units)) * 100);
          const statusLabel =
            v.status === 'in_transit'
              ? 'On the way'
              : v.status === 'assigned'
                ? 'Waiting to leave'
                : v.status === 'out_of_range'
                  ? 'Low fuel / range'
                  : 'Ready at depot';

          return (
            <div
              key={v.id}
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: '#FAF9F5',
                border: '1px solid #DCD9CC',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <strong style={{ fontSize: 13, color: '#112D1E' }}>
                  {v.id} · {v.name}
                </strong>
                <span className={`pill ${v.status === 'in_transit' ? 'warning' : v.status === 'out_of_range' ? 'critical' : 'normal'}`}>
                  {statusLabel}
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: '#4B5D52' }}>
                Space used: <strong>{capPct}%</strong> · Fuel left: <strong>{v.remaining_range_km} km</strong>
                {v.assigned_sector_id ? ` · Heading to ${v.assigned_sector_id}` : ''}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function ResourceDeliveryPanel({ currentPlan, routes = [], onAdvanceDelivery, isBusy }) {
  const allocations = currentPlan?.allocations || [];
  const routeMap = Object.fromEntries(routes.map((r) => [r.id, r]));

  const canAdvance =
    currentPlan && (currentPlan.status === 'approved' || currentPlan.status === 'modified');

  const simpleStatus = (item) => {
    const route = routeMap[item.route_id];
    if (route?.blocked && item.delivery_status !== 'delivered') {
      return { label: 'Delayed (Road Blocked)', tone: 'critical' };
    }
    if (item.delivery_status === 'delivered') return { label: 'Delivered', tone: 'normal' };
    if (item.delivery_status === 'in_transit') return { label: 'On the way', tone: 'warning' };
    return { label: 'Waiting', tone: 'cyan' };
  };

  return (
    <section className="panel" aria-label="Where Are Our Supplies">
      <div className="panel-head">
        <h3>Where Are Our Supplies?</h3>
        <span className="micro">{allocations.length} DELIVERIES</span>
      </div>
      <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {allocations.length === 0 ? (
          <div className="empty-state" style={{ minHeight: 140 }}>
            No deliveries planned yet. Go to &ldquo;Where Should We Send Help?&rdquo; and ask AI to make a plan.
          </div>
        ) : (
          allocations.map((a) => {
            const st = simpleStatus(a);
            return (
              <div
                key={a.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '10px 12px',
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: 8,
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: '#0F172A' }}>
                    {a.sector_name} ({a.sector})
                  </div>
                  <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                    Sending <strong>{a.amount} {RESOURCE_UNITS[a.resource]}</strong> of{' '}
                    {a.resource === 'power' ? 'electricity' : a.resource} · Vehicle: <strong>{a.vehicle_id}</strong>
                  </div>
                  <div style={{ marginTop: 5 }}>
                    <span className={`pill ${st.tone}`}>{st.label}</span>
                  </div>
                </div>

                {a.delivery_status !== 'delivered' && (
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ padding: '6px 12px', fontSize: 11.5 }}
                    disabled={!canAdvance || isBusy || st.tone === 'critical'}
                    onClick={() => onAdvanceDelivery(a.id)}
                  >
                    {a.delivery_status === 'allocated' ? 'Send Now' : 'Mark Delivered'}
                    <ArrowRight size={12} />
                  </button>
                )}
              </div>
            );
          })
        )}

        {!canAdvance && allocations.length > 0 && (
          <div style={{ fontSize: 11.5, color: '#EA580C', fontWeight: 500 }}>
            Please approve the AI plan first so trucks can start delivering.
          </div>
        )}
      </div>
    </section>
  );
}
