import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { formatShortTime } from '../utils/coordinates';

function eventTone(eventType) {
  if (!eventType) return 'cyan';
  if (eventType.includes('approved') || eventType.includes('delivered')) return 'normal';
  if (
    eventType.includes('rejected') ||
    eventType.includes('threat') ||
    eventType.includes('route_blocked') ||
    eventType.includes('shortage_threshold') ||
    eventType.includes('plan_infeasible')
  ) {
    return 'critical';
  }
  if (eventType.includes('modified') || eventType.includes('predicted_shortage') || eventType.includes('demand_spike')) {
    return 'warning';
  }
  return 'cyan';
}

export function DecisionHistoryPanel({ history, alerts = [] }) {
  const [query, setQuery] = useState('');
  const [replayMode, setReplayMode] = useState(false);
  const [replayPlaying, setReplayPlaying] = useState(false);
  const [replayIndex, setReplayIndex] = useState(0);

  // Merge real backend history + real alerts chronologically (newest first for live view)
  const unifiedEvents = useMemo(() => {
    const histItems = (history || []).map((e) => ({
      uid: `H-${e.id}`,
      timestamp: e.timestamp,
      event_type: e.event_type,
      ref: e.plan_id || 'SYSTEM',
      summary: e.summary,
      actor: e.actor || 'system',
      source: 'audit',
    }));

    const alertItems = (alerts || []).map((a) => ({
      uid: `A-${a.id}`,
      timestamp: a.timestamp,
      event_type: a.type,
      ref: a.sector_id || a.route_id || 'ALERT',
      summary: `${a.title}: ${a.message}`,
      actor: 'intelligence_agent',
      source: 'alert',
    }));

    const combined = [...histItems, ...alertItems];
    combined.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return combined;
  }, [history, alerts]);

  const chronological = useMemo(() => [...unifiedEvents].reverse(), [unifiedEvents]);

  useEffect(() => {
    if (!replayMode || !replayPlaying || chronological.length === 0) return;
    const id = window.setInterval(() => {
      setReplayIndex((idx) => {
        if (idx >= chronological.length - 1) {
          setReplayPlaying(false);
          return idx;
        }
        return idx + 1;
      });
    }, 1100);
    return () => window.clearInterval(id);
  }, [replayMode, replayPlaying, chronological.length]);

  const baseList = replayMode
    ? chronological.slice(0, Math.min(chronological.length, replayIndex + 1)).reverse()
    : unifiedEvents;

  const filtered = baseList.filter((entry) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      entry.summary?.toLowerCase().includes(q) ||
      entry.event_type?.toLowerCase().includes(q) ||
      entry.actor?.toLowerCase().includes(q) ||
      entry.ref?.toLowerCase().includes(q)
    );
  });

  const startReplay = () => {
    setReplayMode(true);
    setReplayIndex(0);
    setReplayPlaying(true);
  };

  return (
    <section className="panel" id="section-history" aria-label="Crisis Event Timeline and Audit Trail">
      <div className="panel-head" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h3>Crisis event timeline</h3>
          <span className="micro">RECORDED ALERTS + AUDIT LOG · {unifiedEvents.length}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div className="replay-controls">
            {!replayMode ? (
              <button
                type="button"
                className="btn-outline"
                style={{ padding: '4px 9px', fontSize: 10 }}
                disabled={chronological.length === 0}
                onClick={startReplay}
              >
                <Play size={11} /> Replay Events
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn-cyan"
                  style={{ padding: '4px 9px', fontSize: 10 }}
                  onClick={() => setReplayPlaying((p) => !p)}
                >
                  {replayPlaying ? <Pause size={11} /> : <Play size={11} />}
                  {replayPlaying ? 'Pause' : 'Resume'}
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '4px 8px', fontSize: 10 }}
                  disabled={replayIndex >= chronological.length - 1}
                  onClick={() => setReplayIndex((i) => Math.min(chronological.length - 1, i + 1))}
                >
                  <SkipForward size={11} /> Step
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '4px 8px', fontSize: 10 }}
                  onClick={() => {
                    setReplayPlaying(false);
                    setReplayMode(false);
                  }}
                >
                  <RotateCcw size={11} /> Exit Replay
                </button>
                <span className="mono" style={{ fontSize: 9.5, color: '#67E8F9' }}>
                  {Math.min(replayIndex + 1, chronological.length)}/{chronological.length}
                </span>
              </>
            )}
          </div>

          <input
            type="text"
            className="tac-input mono"
            style={{ width: 185, padding: '4px 8px', fontSize: 10 }}
            placeholder="Filter timeline..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {replayMode && chronological.length > 1 && (
        <div style={{ padding: '6px 14px', borderBottom: '1px solid #DDDCD4', background: '#FAF9F5' }}>
          <input
            type="range"
            aria-label="Timeline replay scrubber"
            className="tac-slider"
            min={0}
            max={chronological.length - 1}
            value={replayIndex}
            onChange={(e) => {
              setReplayPlaying(false);
              setReplayIndex(Number(e.target.value));
            }}
          />
        </div>
      )}

      <div style={{ maxHeight: 300, overflowY: 'auto' }}>
        {filtered.length === 0 ? (
          <div style={{ padding: '18px 16px', color: '#727873', fontSize: 11.5 }}>
            No recorded events yet. Generate or review an allocation plan to record timeline events.
          </div>
        ) : (
          filtered.map((entry) => (
            <div className="history-row" key={entry.uid}>
              <span style={{ color: '#727873' }}>{formatShortTime(entry.timestamp)} UTC</span>
              <span>
                <span className={`pill ${eventTone(entry.event_type)}`} style={{ fontSize: 7.5 }}>
                  {entry.event_type.replace(/_/g, ' ')}
                </span>
              </span>
              <span style={{ color: '#E66B35', fontWeight: 600 }}>{entry.ref}</span>
              <span style={{ color: '#202629', fontFamily: 'var(--font-sans)', fontSize: 11.5 }}>
                {entry.summary}{' '}
                <span style={{ color: '#727873', fontSize: 10 }}>({entry.actor})</span>
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
