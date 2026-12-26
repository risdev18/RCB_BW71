import { useEffect, useState } from 'react';
import { CheckCircle2, Plug, X } from 'lucide-react';
import { RESOURCE_UNITS } from '../config/env';

export function ModifyPlanModal({ open, plan, vehicles, onClose, onSubmit, isBusy }) {
  const [reason, setReason] = useState('Commander override to prioritize critical sector');
  const [rows, setRows] = useState([]);
  const [localError, setLocalError] = useState(null);

  useEffect(() => {
    if (open && plan) {
      setLocalError(null);
      setRows(
        plan.allocations.slice(0, 6).map((a) => ({
          id: a.id,
          sector: a.sector,
          sector_name: a.sector_name,
          resource: a.resource,
          amount: a.amount,
          vehicle_id: a.vehicle_id,
        }))
      );
    }
  }, [open, plan]);

  if (!open || !plan) return null;

  const updateRow = (idx, patch) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLocalError(null);
    if (!reason.trim()) {
      setLocalError('Please provide a reason for modifying this plan.');
      return;
    }
    const overrides = rows.map((r) => ({
      sector: r.sector,
      resource: r.resource,
      amount: Math.max(1, Number(r.amount) || 1),
      vehicle_id: r.vehicle_id,
    }));
    const result = await onSubmit(plan.id, { reason: reason.trim(), overrides });
    if (result?.ok) {
      onClose();
    } else {
      setLocalError(result?.error || 'Modification violates one or more hard constraints.');
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Modify Allocation Plan">
      <form className="modal-card" onSubmit={handleSave}>
        <div className="modal-head">
          <div>
            <div className="micro" style={{ color: '#75d9e9' }}>
              HUMAN OVERRIDE · {plan.id}
            </div>
            <h3 style={{ margin: '2px 0 0', fontSize: 14, color: '#f0f5f7' }}>
              Modify AI Allocation Plan
            </h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={14} />
          </button>
        </div>

        <div className="modal-body">
          <p style={{ margin: 0, fontSize: 11, color: '#8c9ba9' }}>
            Adjust quantities or vehicle assignments below. All overrides are checked against the 4
            hard constraints (depot stock, vehicle capacity, round-trip range, and threat blockage).
          </p>

          {localError && <div className="alert-item">{localError}</div>}

          <div className="tac-table-wrap">
            <table className="tac-table">
              <thead>
                <tr>
                  <th>Sector</th>
                  <th>Resource</th>
                  <th>Amount</th>
                  <th>Vehicle</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => (
                  <tr key={r.id}>
                    <td>
                      <strong className="mono" style={{ color: '#75d9e9' }}>
                        {r.sector}
                      </strong>
                      <div style={{ fontSize: 9.5, color: '#758493' }}>{r.sector_name}</div>
                    </td>
                    <td style={{ textTransform: 'capitalize' }}>
                      {r.resource} ({RESOURCE_UNITS[r.resource]})
                    </td>
                    <td style={{ width: 105 }}>
                      <input
                        type="number"
                        min={1}
                        className="tac-input mono"
                        value={r.amount}
                        onChange={(e) => updateRow(idx, { amount: e.target.value })}
                      />
                    </td>
                    <td style={{ width: 135 }}>
                      <select
                        className="tac-select mono"
                        value={r.vehicle_id}
                        onChange={(e) => updateRow(idx, { vehicle_id: e.target.value })}
                      >
                        {vehicles.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.id} ({v.max_capacity_units}u · {v.remaining_range_km}km)
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <label className="micro" style={{ display: 'block', marginBottom: 5 }}>
              Commander Rationale (Required)
            </label>
            <textarea
              className="tac-textarea"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why these overrides are needed..."
            />
          </div>
        </div>

        <div className="modal-foot">
          <button type="button" className="btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-cyan" disabled={isBusy}>
            Validate &amp; Apply Overrides
          </button>
        </div>
      </form>
    </div>
  );
}

export function RejectPlanModal({ open, plan, onClose, onSubmit, isBusy }) {
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState(null);

  useEffect(() => {
    if (open) {
      setReason('');
      setLocalError(null);
    }
  }, [open]);

  if (!open || !plan) return null;

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setLocalError('A rejection reason is mandatory for the audit trail.');
      return;
    }
    const res = await onSubmit(plan.id, reason.trim());
    if (res?.ok) {
      onClose();
    } else {
      setLocalError(res?.error || 'Could not reject plan.');
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Reject Allocation Plan">
      <form className="modal-card" style={{ maxWidth: 460 }} onSubmit={handleConfirm}>
        <div className="modal-head">
          <div>
            <div className="micro" style={{ color: '#f47573' }}>
              REJECTION AUDIT · {plan.id}
            </div>
            <h3 style={{ margin: '2px 0 0', fontSize: 14, color: '#f0f5f7' }}>
              Reject AI Allocation Plan
            </h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={14} />
          </button>
        </div>
        <div className="modal-body">
          <p style={{ margin: 0, fontSize: 11, color: '#8c9ba9' }}>
            Rejecting this plan preserves depot stock and logs your justification permanently in the
            audit trail.
          </p>
          {localError && <div className="alert-item">{localError}</div>}
          <div>
            <label className="micro" style={{ display: 'block', marginBottom: 5 }}>
              Rejection Reason (Mandatory)
            </label>
            <textarea
              className="tac-textarea"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Hold medical reserve for incoming coastal surge..."
              autoFocus
            />
          </div>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-danger-outline" disabled={isBusy}>
            Confirm Rejection
          </button>
        </div>
      </form>
    </div>
  );
}

export function ConnectionModal({
  open,
  mode,
  apiBaseUrl,
  wsUrl,
  wsStatus,
  onSave,
  onTestHealth,
  onClose,
}) {
  const [nextMode, setNextMode] = useState(mode);
  const [nextApi, setNextApi] = useState(apiBaseUrl);
  const [nextWs, setNextWs] = useState(wsUrl);
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (open) {
      setNextMode(mode);
      setNextApi(apiBaseUrl);
      setNextWs(wsUrl);
      setTestResult(null);
    }
  }, [open, mode, apiBaseUrl, wsUrl]);

  if (!open) return null;

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await onTestHealth(nextApi);
      setTestResult({ ok: true, text: `Connected: ${res.service || 'ResilientEdge AI'} (${res.status})` });
    } catch (err) {
      setTestResult({ ok: false, text: err.message });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Backend Connection">
      <div className="modal-card" style={{ maxWidth: 480 }}>
        <div className="modal-head">
          <div>
            <div className="micro" style={{ color: '#75d9e9' }}>
              API CONTRACT INTEGRATION
            </div>
            <h3 style={{ margin: '2px 0 0', fontSize: 14, color: '#f0f5f7', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Plug size={14} color="#75d9e9" /> Backend &amp; WebSocket Link
            </h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={14} />
          </button>
        </div>

        <div className="modal-body">
          {typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app') && (
            <div style={{ padding: '10px 12px', borderRadius: 8, background: '#DCFCE7', border: '1px solid #16834F', color: '#073F2B', fontSize: 12 }}>
              <strong>Standalone Demo Mode Active:</strong> On Vercel, all AI planning, map, What-If, and delivery features run directly in your browser with no external backend required.
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className={nextMode === 'mock' ? 'btn-cyan' : 'btn-outline'}
              onClick={() => setNextMode('mock')}
              style={{ justifyContent: 'center' }}
            >
              Demo Simulation
            </button>
            <button
              type="button"
              className={nextMode === 'live' ? 'btn-cyan' : 'btn-outline'}
              onClick={() => setNextMode('live')}
              style={{ justifyContent: 'center' }}
            >
              Live FastAPI Backend
            </button>
          </div>

          {nextMode === 'live' && (
            <>
              <div>
                <label className="micro" style={{ display: 'block', marginBottom: 4 }}>
                  REST API Base URL
                </label>
                <input
                  className="tac-input mono"
                  value={nextApi}
                  onChange={(e) => setNextApi(e.target.value)}
                  placeholder="http://localhost:8000"
                />
              </div>

              <div>
                <label className="micro" style={{ display: 'block', marginBottom: 4 }}>
                  WebSocket Stream URL
                </label>
                <input
                  className="tac-input mono"
                  value={nextWs}
                  onChange={(e) => setNextWs(e.target.value)}
                  placeholder="ws://localhost:8000/ws"
                />
                <div className="micro" style={{ marginTop: 4, fontSize: 8 }}>
                  Current WS status: {wsStatus.toUpperCase()}
                </div>
              </div>

              <button type="button" className="btn-outline" onClick={handleTest} disabled={testing}>
                {testing ? 'Testing /health...' : 'Test Backend /health'}
              </button>

              {testResult && (
                <div
                  className={testResult.ok ? 'impact-row' : 'alert-item'}
                  style={{ marginTop: 0, fontSize: 11 }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {testResult.ok && <CheckCircle2 size={13} color="#7cde98" />}
                    {testResult.text}
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        <div className="modal-foot">
          <button type="button" className="btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-cyan"
            onClick={() => {
              onSave({ mode: nextMode, apiBaseUrl: nextApi, wsUrl: nextWs });
              onClose();
            }}
          >
            Apply Connection Mode
          </button>
        </div>
      </div>
    </div>
  );
}
