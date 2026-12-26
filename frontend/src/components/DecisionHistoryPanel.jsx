import { useState } from 'react';
import { formatShortTime } from '../utils/coordinates';

function eventTone(eventType) {
  if (eventType.includes('approved')) return 'normal';
  if (eventType.includes('rejected') || eventType.includes('threat')) return 'critical';
  if (eventType.includes('modified')) return 'warning';
  return 'cyan';
}

export function DecisionHistoryPanel({ history }) {
  const [query, setQuery] = useState('');

  const filtered = history.filter((entry) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      entry.summary?.toLowerCase().includes(q) ||
      entry.event_type?.toLowerCase().includes(q) ||
      entry.actor?.toLowerCase().includes(q) ||
      entry.plan_id?.toLowerCase().includes(q)
    );
  });

  return (
    <section className="panel" id="section-history" aria-label="Decision History and Audit Trail">
      <div className="panel-head" style={{ flexWrap: 'wrap' }}>
        <h3>Decision history</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input
            type="text"
            className="tac-input mono"
            style={{ width: 200, padding: '4px 8px', fontSize: 10 }}
            placeholder="Filter audit trail..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <span className="micro">AUDIT LOG · {history.length}</span>
        </div>
      </div>

      <div style={{ maxHeight: 280, overflowY: 'auto' }}>
        {filtered.length === 0 ? (
          <div style={{ padding: '18px 16px', color: '#758493', fontSize: 11 }}>
            No matching audit entries. Review and approve an allocation plan to record decisions.
          </div>
        ) : (
          filtered.map((entry) => (
            <div className="history-row" key={entry.id}>
              <span style={{ color: '#758493' }}>{formatShortTime(entry.timestamp)} UTC</span>
              <span>
                <span className={`pill ${eventTone(entry.event_type)}`} style={{ fontSize: 7.5 }}>
                  {entry.event_type.replace(/_/g, ' ')}
                </span>
              </span>
              <span style={{ color: '#9de7e9' }}>{entry.plan_id || 'SYSTEM'}</span>
              <span style={{ color: '#dce4ec', fontFamily: 'var(--font-sans)', fontSize: 11 }}>
                {entry.summary}{' '}
                <span style={{ color: '#758493', fontSize: 9.5 }}>({entry.actor})</span>
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
