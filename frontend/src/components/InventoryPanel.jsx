export function InventoryPanel({ depot }) {
  if (!depot) {
    return (
      <section className="panel" id="section-inventory">
        <div className="panel-head">
          <h3>Central inventory</h3>
          <span className="micro">HUB-01</span>
        </div>
        <div className="panel-body">
          <div className="skeleton" style={{ height: 96 }} />
        </div>
      </section>
    );
  }

  const items = [
    {
      key: 'medical',
      label: 'Medical supplies',
      unit: 'kits',
      color: '#75d9e9',
    },
    {
      key: 'water',
      label: 'Drinking water',
      unit: 'L',
      color: '#6f9fd4',
    },
    {
      key: 'power',
      label: 'Emergency power',
      unit: 'kWh',
      color: '#c1b485',
    },
  ];

  return (
    <section className="panel" id="section-inventory" aria-label="Central Resource Inventory">
      <div className="panel-head">
        <h3>Central inventory</h3>
        <span className="micro">HUB-01</span>
      </div>
      <div className="panel-body">
        {items.map((item) => {
          const avail = depot.available[item.key] ?? 0;
          const init = Math.max(1, depot.initial[item.key] ?? 1);
          const pct = Math.round((avail / init) * 100);
          return (
            <div className="inv-row" key={item.key}>
              <div className="inv-head">
                <span style={{ color: '#dce4ec' }}>{item.label}</span>
                <span className="mono" style={{ color: '#f0f5f7', fontSize: 11 }}>
                  {avail.toLocaleString()} {item.unit}{' '}
                  <span style={{ color: '#758493', fontSize: 9 }}>({pct}%)</span>
                </span>
              </div>
              <div className="inv-track">
                <div
                  className="inv-fill"
                  style={{ width: `${Math.min(100, pct)}%`, background: item.color }}
                />
              </div>
            </div>
          );
        })}

        <div
          style={{
            marginTop: 14,
            paddingTop: 10,
            borderTop: '1px solid #1f2e3b',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 10,
            color: '#758493',
          }}
        >
          <span>Depot coordinates</span>
          <span className="mono" style={{ color: '#9de7e9' }}>
            0.0 km, 0.0 km · {depot.name}
          </span>
        </div>
      </div>
    </section>
  );
}
