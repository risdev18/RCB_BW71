import { useState } from 'react';
import { formatShortTime } from '../utils/coordinates';

function eventTone(eventType) {
  if (!eventType) return 'cyan';
  if (eventType.includes('approved') || eventType.includes('delivered')) return 'normal';
  if (eventType.includes('rejected') || eventType.includes('threat')) return 'critical';
  if (eventType.includes('modified')) return 'warning';
  return 'cyan';
}

function friendlyEventLabel(eventType) {
  const map = {
    plan_generated: 'AI made a plan',
    plan_approved: 'Plan approved',
    plan_rejected: 'Plan rejected',
    plan_modified: 'Plan changed & approved',
    threat_updated_reallocation: 'Road/danger changed · AI re-planned',
    delivery_status_changed: 'Delivery updated',
    simulation_reset: 'Simulation reset',
  };
  return map[eventType] || eventType.replace(/_/g, ' ');
}

export function DecisionHistoryPanel({ history }) {
  const [query, setQuery] = useState('');

  // Newest first
  const sorted = [...(history || [])].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const filtered = sorted.filter((entry) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      entry.summary?.toLowerCase().includes(q) ||
      entry.event_type?.toLowerCase().includes(q) ||
      entry.actor?.toLowerCase().includes(q)
    );
  });

  return (
    <section className="panel" id="section-history" aria-label="Decision History">
      <div className="panel-head" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3 style={{ fontSize: 16 }}>History (Newest First)</h3>
          <div style={{ fontSize: 12, color: '#475569' }}>
            Every AI plan, human approval, change, rejection, and delivery is saved here.
          </div>
        </div>
        <input
          type="text"
          className="tac-input"
          style={{ width: 220, padding: '6px 10px', fontSize: 12 }}
          placeholder="Search history..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div style={{ maxHeight: 480, overflowY: 'auto' }}>
        {filtered.length === 0 ? (
          <div style={{ padding: 24, color: '#64748B', fontSize: 13, textAlign: 'center' }}>
            No history recorded yet. Make or approve a plan to see it here.
          </div>
        ) : (
          filtered.map((entry) => (
            <div className="history-row" key={entry.id} style={{ gridTemplateColumns: '115px 190px 1fr' }}>
              <span style={{ color: '#64748B' }}>{formatShortTime(entry.timestamp)}</span>
              <span>
                <span className={`pill ${eventTone(entry.event_type)}`} style={{ fontSize: 9 }}>
                  {friendlyEventLabel(entry.event_type)}
                </span>
              </span>
              <span style={{ color: '#0F172A', fontFamily: 'var(--font-sans)', fontSize: 12.5 }}>
                {entry.summary}{' '}
                <span style={{ color: '#64748B', fontSize: 11 }}>· by {entry.actor}</span>
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
