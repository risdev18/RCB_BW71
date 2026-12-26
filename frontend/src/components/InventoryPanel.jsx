import { Droplets, HeartPulse, Plus, Zap } from 'lucide-react';

export function InventoryPanel({ depot, currentPlan, onRestock, isBusy }) {
  if (!depot) {
    return (
      <section className="panel" id="section-inventory">
        <div className="panel-head">
          <h3>What Supplies Do We Have?</h3>
          <span className="micro">RESCUE CENTRE</span>
        </div>
        <div className="panel-body">
          <div className="skeleton" style={{ height: 96 }} />
        </div>
      </section>
    );
  }

  const allocatedByRes = { medical: 0, water: 0, power: 0 };
  if (currentPlan?.allocations) {
    currentPlan.allocations.forEach((a) => {
      allocatedByRes[a.resource] = (allocatedByRes[a.resource] || 0) + a.amount;
    });
  }

  const items = [
    { key: 'medical', label: 'Medicine', unit: 'kits', step: 25, color: '#DC2626', icon: HeartPulse },
    { key: 'water', label: 'Clean Water', unit: 'litres', step: 500, color: '#2563EB', icon: Droplets },
    { key: 'power', label: 'Electricity', unit: 'units', step: 100, color: '#EA580C', icon: Zap },
  ];

  return (
    <section className="panel" id="section-inventory" aria-label="What Supplies Do We Have">
      <div className="panel-head">
        <h3>What Supplies Do We Have?</h3>
        <span className="micro">{depot.name}</span>
      </div>
      <div className="panel-body">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
          {items.map((item) => {
            const Icon = item.icon;
            const avail = depot.available[item.key] ?? 0;
            const init = Math.max(1, depot.initial[item.key] ?? 1);
            const used = Math.max(0, init - avail);
            const planned = allocatedByRes[item.key] || 0;
            const pct = Math.round((avail / init) * 100);

            return (
              <div
                key={item.key}
                style={{
                  background: '#FAF9F5',
                  border: '1px solid #DCD9CC',
                  borderRadius: 10,
                  padding: 14,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Icon size={18} color={item.color} />
                  <strong style={{ fontSize: 15, color: '#112D1E' }}>{item.label}</strong>
                </div>

                <div className="mono" style={{ fontSize: 22, fontWeight: 700, color: '#112D1E', marginBottom: 6 }}>
                  {avail.toLocaleString()} <span style={{ fontSize: 12, color: '#4B5D52' }}>{item.unit} left</span>
                </div>

                <div className="inv-bar" style={{ marginBottom: 10 }}>
                  <span style={{ width: `${Math.min(100, pct)}%`, background: item.color }} />
                </div>

                <div style={{ fontSize: 12, color: '#4B5D52', display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div>Already sent / used: <strong>{used.toLocaleString()} {item.unit}</strong></div>
                  <div>Planned in current plan: <strong>{planned.toLocaleString()} {item.unit}</strong></div>
                  <div>Remaining in storage: <strong>{avail.toLocaleString()} {item.unit}</strong> ({pct}%)</div>
                </div>

                {onRestock && (
                  <button
                    type="button"
                    className="btn-outline"
                    style={{ marginTop: 10, width: '100%', padding: '5px 10px', fontSize: 11.5 }}
                    disabled={isBusy}
                    onClick={() => onRestock({ [item.key]: item.step })}
                  >
                    <Plus size={12} /> Add +{item.step} {item.unit}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
