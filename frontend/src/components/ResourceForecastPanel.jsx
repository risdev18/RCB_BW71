import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, ChevronDown, ChevronUp, Clock, ShieldAlert, TrendingDown } from 'lucide-react';
import { RESOURCE_UNITS } from '../config/env';

const RISK_META = {
  imminent: { label: 'IMMINENT', color: '#932B2B', bg: 'rgba(201, 76, 76, 0.14)', border: 'rgba(201, 76, 76, 0.45)' },
  high: { label: 'HIGH', color: '#B44B1D', bg: 'rgba(230, 107, 53, 0.14)', border: 'rgba(230, 107, 53, 0.45)' },
  moderate: { label: 'MODERATE', color: '#845E17', bg: 'rgba(215, 163, 68, 0.16)', border: 'rgba(215, 163, 68, 0.45)' },
  low: { label: 'LOW', color: '#41593D', bg: 'rgba(130, 151, 125, 0.16)', border: 'rgba(130, 151, 125, 0.45)' },
};

export function PreventionWindowCard({ predictions, horizonHours, selectedSectorId, onSelectSector, onJumpToForecast }) {
  if (!predictions?.predictions) {
    return (
      <section className="panel">
        <div className="panel-head">
          <h3>
            <Clock size={14} color="#E66B35" />
            Prevention window
          </h3>
          <span className="micro">SIMULATED ESTIMATES</span>
        </div>
        <div className="panel-body">
          <div className="skeleton" style={{ height: 110 }} />
        </div>
      </section>
    );
  }

  const atRisk = predictions.predictions.filter(
    (p) => p.overall_risk === 'imminent' || p.overall_risk === 'high' || p.overall_risk === 'moderate'
  );

  return (
    <section className="panel" aria-label="Prevention Window Forecast Summary">
      <div className="panel-head">
        <h3>
          <Clock size={14} color="#E66B35" />
          Prevention window ({horizonHours}h horizon)
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="pill warning" style={{ fontSize: 8 }}>SIMULATED ESTIMATE</span>
          {onJumpToForecast && (
            <button type="button" className="btn-outline" style={{ padding: '3px 9px', fontSize: 10.5 }} onClick={onJumpToForecast}>
              Full Forecast
            </button>
          )}
        </div>
      </div>
      <div className="panel-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 12, color: '#464C48', flexWrap: 'wrap', gap: 6 }}>
          <span>
            <strong style={{ color: '#C94C4C' }}>{predictions.summary.imminent_sectors.length}</strong> imminent ·{' '}
            <strong style={{ color: '#E66B35' }}>{predictions.summary.sectors_at_risk_count}</strong> total at risk within {horizonHours}h
          </span>
          <span className="micro">ESTIMATES · NOT CERTAINTIES</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', gap: 10 }}>
          {atRisk.slice(0, 4).map((pred) => {
            const rm = RISK_META[pred.overall_risk] || RISK_META.low;
            const res = pred.earliest_critical_resource;
            const fc = pred.resources[res];
            const isSelected = pred.sector_id === selectedSectorId;
            return (
              <button
                key={pred.sector_id}
                type="button"
                onClick={() => onSelectSector(pred.sector_id)}
                className={`forecast-mini-card${isSelected ? ' selected' : ''}`}
                style={{ borderColor: isSelected ? '#E66B35' : rm.border, background: rm.bg }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                  <span className="mono" style={{ fontWeight: 700, color: '#202629', fontSize: 12 }}>
                    {pred.sector_id}
                  </span>
                  <span className="mono" style={{ fontSize: 9, color: rm.color, fontWeight: 700 }}>
                    {rm.label}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: '#202629', textAlign: 'left', marginTop: 4 }}>
                  {res}: <strong>{pred.earliest_hours_until_critical}h</strong> to critical
                </div>
                <div className="micro" style={{ fontSize: 8.5, color: '#5A605C', textAlign: 'left', marginTop: 2 }}>
                  Preempt: +{fc?.recommended_preemptive_amount ?? 0} {RESOURCE_UNITS[res]}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function ResourceForecastPanel({
  predictions,
  predictionsLoading,
  horizonHours,
  onChangeHorizon,
  selectedSectorId,
  onSelectSector,
}) {
  const [resourceFilter, setResourceFilter] = useState('medical');
  const [expandedIds, setExpandedIds] = useState({});
  const [showAllCards, setShowAllCards] = useState(false);

  const toggleExpand = (secId, e) => {
    e.stopPropagation();
    setExpandedIds((prev) => ({ ...prev, [secId]: !prev[secId] }));
  };

  if (!predictions?.predictions) {
    return (
      <section className="panel" id="section-forecast" aria-label="Resource Shortage Forecast">
        <div className="panel-head">
          <h3>
            <TrendingDown size={14} color="#E66B35" />
            Resource shortage forecast
          </h3>
          <span className="micro">LOADING FORECAST...</span>
        </div>
        <div className="panel-body">
          <div className="skeleton" style={{ height: 220 }} />
        </div>
      </section>
    );
  }

  const list = predictions.predictions;
  const chartData = list.map((p) => {
    const fc = p.resources[resourceFilter];
    return {
      sector: p.sector_id,
      Current: fc.current + fc.incoming_scheduled,
      Projected: fc.projected_level,
      CriticalThreshold: fc.critical_threshold,
    };
  });

  return (
    <section className="panel" id="section-forecast" aria-label="Resource Shortage Forecast">
      <div className="panel-head" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h3>
            <TrendingDown size={14} color="#E66B35" />
            Resource shortage forecast
          </h3>
          <span className="pill warning" style={{ fontSize: 8.5 }}>
            SIMULATED ESTIMATES · {horizonHours}H HORIZON
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="micro">HORIZON:</span>
            <input
              type="range"
              aria-label="Forecast horizon hours"
              className="tac-slider"
              style={{ width: 110 }}
              min={1}
              max={72}
              step={1}
              value={horizonHours}
              onChange={(e) => onChangeHorizon(Number(e.target.value))}
            />
            <span className="mono" style={{ color: '#E66B35', fontSize: 11.5, fontWeight: 700, minWidth: 32 }}>
              {horizonHours}h
            </span>
          </div>
          {[6, 12, 24, 48, 72].map((h) => (
            <button
              key={h}
              type="button"
              className={horizonHours === h ? 'btn-primary' : 'btn-outline'}
              style={{ padding: '4px 9px', fontSize: 10 }}
              onClick={() => onChangeHorizon(h)}
            >
              {h}h
            </button>
          ))}
        </div>
      </div>

      <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="forecast-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertCircle size={15} color="#D7A344" />
            <span style={{ fontSize: 12, color: '#202629' }}>
              Forecasting <strong>{list.length} sectors</strong> over{' '}
              <strong>{horizonHours} hours</strong> using simulated hourly burn rates and scheduled deliveries.{' '}
              <strong style={{ color: '#C94C4C' }}>
                {predictions.summary.imminent_sectors.length} imminent
              </strong>{' '}
              ·{' '}
              <strong style={{ color: '#E66B35' }}>
                {predictions.summary.sectors_at_risk_count} at risk
              </strong>
              {predictionsLoading ? ' · Updating…' : ''}
            </span>
          </div>
          <span className="micro">ESTIMATES ONLY · NOT CERTAINTIES</span>
        </div>

        <div className="forecast-top-grid">
          <div className="sub-panel">
            <div className="sub-panel-head">
              <span className="micro" style={{ color: '#202629', fontWeight: 600 }}>SECTOR RISK HEATMAP ({horizonHours}H)</span>
              <span className="micro">CLICK TO SELECT</span>
            </div>
            <div className="heatmap-table">
              <div className="heatmap-row header">
                <span>SECTOR</span>
                <span>MEDICAL</span>
                <span>WATER</span>
                <span>POWER</span>
                <span>EARLIEST</span>
              </div>
              {list.map((p) => {
                const isSel = p.sector_id === selectedSectorId;
                return (
                  <button
                    key={p.sector_id}
                    type="button"
                    className={`heatmap-row body${isSel ? ' selected' : ''}`}
                    onClick={() => onSelectSector(p.sector_id)}
                  >
                    <span className="mono" style={{ fontWeight: 700, color: '#202629', textAlign: 'left' }}>
                      {p.sector_id}
                    </span>
                    {['medical', 'water', 'power'].map((res) => {
                      const rm = RISK_META[p.resources[res].risk_level] || RISK_META.low;
                      return (
                        <span
                          key={res}
                          className="heat-cell"
                          style={{ background: rm.bg, color: rm.color, borderColor: rm.border }}
                        >
                          {rm.label}
                        </span>
                      );
                    })}
                    <span className="mono" style={{ fontSize: 10.5, color: '#202629', fontWeight: 600 }}>
                      {p.earliest_hours_until_critical}h
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sub-panel">
            <div className="sub-panel-head">
              <span className="micro" style={{ color: '#202629', fontWeight: 600 }}>CURRENT VS. PROJECTED ({horizonHours}H)</span>
              <div style={{ display: 'flex', gap: 4 }}>
                {['medical', 'water', 'power'].map((res) => (
                  <button
                    key={res}
                    type="button"
                    className={resourceFilter === res ? 'btn-primary' : 'btn-outline'}
                    style={{ padding: '3px 8px', fontSize: 9.5 }}
                    onClick={() => setResourceFilter(res)}
                  >
                    {res}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ height: 230, marginTop: 6 }}>
              <ResponsiveContainer width="100%" height={224} minWidth={0}>
                <BarChart data={chartData} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DB" vertical={false} />
                  <XAxis dataKey="sector" stroke="#727873" tick={{ fontSize: 10, fill: '#202629' }} />
                  <YAxis stroke="#727873" tick={{ fontSize: 9, fill: '#727873' }} />
                  <Tooltip
                    contentStyle={{
                      background: '#202629',
                      border: '1px solid #343D42',
                      borderRadius: 6,
                      color: '#F2F0E9',
                      fontSize: 10.5,
                      fontFamily: 'IBM Plex Mono, monospace',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Bar dataKey="Current" fill="#82977D" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="Projected" fill="#C94C4C" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="CriticalThreshold" name="Critical Line" fill="#D7A344" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Focused Selected Sector Forecast (or all 8 when expanded) */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span className="micro" style={{ color: '#202629', fontWeight: 600 }}>
            {showAllCards ? `ALL ${list.length} SECTORS` : `SELECTED SECTOR DETAIL (${selectedSectorId || list[0]?.sector_id})`}
          </span>
          <button
            type="button"
            className="btn-outline"
            style={{ padding: '4px 10px', fontSize: 10.5 }}
            onClick={() => setShowAllCards((v) => !v)}
          >
            {showAllCards ? 'Show Selected Sector Only' : `Compare All ${list.length} Sectors`}
          </button>
        </div>

        <div className="forecast-cards-grid" style={showAllCards ? undefined : { gridTemplateColumns: '1fr' }}>
          {(showAllCards
            ? list
            : list.filter((p) => p.sector_id === (selectedSectorId || list[0]?.sector_id))
          ).map((p) => {
            const rm = RISK_META[p.overall_risk] || RISK_META.low;
            const isSel = p.sector_id === selectedSectorId;
            const isExpanded = !showAllCards || Boolean(expandedIds[p.sector_id]);
            return (
              <div
                key={p.sector_id}
                className={`forecast-sector-card${isSel ? ' selected' : ''}`}
                onClick={() => onSelectSector(p.sector_id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelectSector(p.sector_id);
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div>
                    <span className="mono" style={{ color: '#E66B35', fontWeight: 700, marginRight: 6 }}>
                      {p.sector_id}
                    </span>
                    <span style={{ fontWeight: 700, color: '#202629', fontSize: 12.5 }}>
                      {p.sector_name}
                    </span>
                  </div>
                  <span className="heat-cell" style={{ background: rm.bg, color: rm.color, borderColor: rm.border }}>
                    {rm.label}
                  </span>
                </div>

                <div className="forecast-res-grid">
                  {['medical', 'water', 'power'].map((res) => {
                    const fc = p.resources[res];
                    const rMeta = RISK_META[fc.risk_level] || RISK_META.low;
                    return (
                      <div key={res} className="forecast-res-box">
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9.5 }}>
                          <span style={{ textTransform: 'uppercase', color: '#727873', fontWeight: 600 }}>{res}</span>
                          <span className="mono" style={{ color: rMeta.color, fontWeight: 700 }}>{rMeta.label}</span>
                        </div>
                        <div className="mono" style={{ fontSize: 11, color: '#202629', marginTop: 3 }}>
                          {fc.current} → <strong style={{ color: fc.will_cross_critical ? '#C94C4C' : '#41593D' }}>{fc.projected_level}</strong> {RESOURCE_UNITS[res]}
                        </div>
                        <div style={{ fontSize: 9.5, color: '#727873', marginTop: 2 }}>
                          Crit: {fc.hours_until_critical}h · Depl: {fc.hours_until_depletion}h
                        </div>
                        <div style={{ fontSize: 9.5, color: '#E66B35', fontWeight: 600, marginTop: 2 }}>
                          Preempt: +{fc.recommended_preemptive_amount} {RESOURCE_UNITS[res]}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                  <span className="micro" style={{ fontSize: 8.5 }}>
                    BURN TRENDS &amp; RATIONALE
                  </span>
                  <button
                    type="button"
                    className="btn-outline"
                    style={{ padding: '2px 8px', fontSize: 9.5 }}
                    onClick={(e) => toggleExpand(p.sector_id, e)}
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp size={11} /> Hide Explanation
                      </>
                    ) : (
                      <>
                        <ChevronDown size={11} /> Explain Forecast
                      </>
                    )}
                  </button>
                </div>

                {isExpanded && (
                  <div style={{ fontSize: 11, color: '#464C48', marginTop: 8, padding: '8px 10px', background: '#FAF9F5', border: '1px solid #DDDCD4', borderRadius: 4, lineHeight: 1.45 }}>
                    <ShieldAlert size={11} color={rm.color} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    {p.explanation}
                    <div className="mono" style={{ fontSize: 9.5, color: '#727873', marginTop: 4 }}>
                      Hourly burn: Med {p.resources.medical.hourly_burn_rate}/hr · Water {p.resources.water.hourly_burn_rate}/hr · Power {p.resources.power.hourly_burn_rate}/hr
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
