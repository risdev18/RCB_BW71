import { useState } from 'react';
import { getFulfillmentPct, getStatusMeta } from '../utils/coordinates';

export function SectorIntelligencePanel({ sectors, routes, selectedSectorId, onSelectSector }) {
  const [filter, setFilter] = useState('all');

  const filtered = sectors.filter((s) => {
    if (filter === 'all') return true;
    const meta = getStatusMeta(s.status);
    return meta.tone === filter;
  });

  return (
    <section className="panel" aria-label="Sector Intelligence Matrix">
      <div className="panel-head" style={{ flexWrap: 'wrap' }}>
        <h3>Sector intelligence matrix</h3>
        <div style={{ display: 'flex', gap: 5 }}>
          {['all', 'critical', 'warning', 'normal'].map((key) => (
            <button
              key={key}
              type="button"
              className={filter === key ? 'btn-cyan' : 'btn-outline'}
              style={{ padding: '3px 8px', fontSize: 9, textTransform: 'uppercase' }}
              onClick={() => setFilter(key)}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      <div className="tac-table-wrap">
        <table className="tac-table">
          <thead>
            <tr>
              <th>Sector</th>
              <th>Status</th>
              <th>Population</th>
              <th>Medical</th>
              <th>Water</th>
              <th>Power</th>
              <th>Vulnerability</th>
              <th>Route</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((s) => {
              const meta = getStatusMeta(s.status);
              const route = routes.find((r) => r.to_sector_id === s.id);
              const medPct = getFulfillmentPct(s.current_levels.medical, s.target_levels.medical);
              const watPct = getFulfillmentPct(s.current_levels.water, s.target_levels.water);
              const pwrPct = getFulfillmentPct(s.current_levels.power, s.target_levels.power);
              return (
                <tr
                  key={s.id}
                  className={s.id === selectedSectorId ? 'selected-row' : ''}
                  style={{ cursor: 'pointer' }}
                  onClick={() => onSelectSector(s.id)}
                >
                  <td>
                    <strong className="mono" style={{ color: '#75d9e9', marginRight: 6 }}>
                      {s.id}
                    </strong>
                    {s.name}
                  </td>
                  <td>
                    <span className={`pill ${meta.tone}`}>{meta.short}</span>
                  </td>
                  <td className="mono">{s.population.toLocaleString()}</td>
                  <td className="mono">
                    <span style={{ color: medPct < 30 ? '#f47573' : '#dce4ec' }}>{medPct}%</span>{' '}
                    <span style={{ color: '#758493', fontSize: 9 }}>
                      ({s.current_levels.medical}/{s.target_levels.medical})
                    </span>
                  </td>
                  <td className="mono">
                    <span style={{ color: watPct < 30 ? '#f47573' : '#dce4ec' }}>{watPct}%</span>{' '}
                    <span style={{ color: '#758493', fontSize: 9 }}>
                      ({s.current_levels.water}/{s.target_levels.water})
                    </span>
                  </td>
                  <td className="mono">
                    <span style={{ color: pwrPct < 30 ? '#f47573' : '#dce4ec' }}>{pwrPct}%</span>{' '}
                    <span style={{ color: '#758493', fontSize: 9 }}>
                      ({s.current_levels.power}/{s.target_levels.power})
                    </span>
                  </td>
                  <td className="mono">{Math.round(s.vulnerability * 100)}%</td>
                  <td className="mono">
                    {route?.blocked ? (
                      <span style={{ color: '#f47573' }}>BLOCKED</span>
                    ) : (
                      <span style={{ color: '#7cde98' }}>
                        {route?.distance_km}km · {route?.estimated_time_min}m
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
