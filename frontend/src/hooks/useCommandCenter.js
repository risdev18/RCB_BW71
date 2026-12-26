import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ENV } from '../config/env';
import {
  DEFAULT_WEIGHTS,
  checkHardConstraints,
  computeCompositeScores,
  computePlanMetrics,
  createInitialDataset,
  generatePlan,
  recomputeRoutesAndStatuses,
  simulateScenario,
} from '../data/mockSimulation';
import { createApiClient } from '../services/api';
import { ResilientEdgeSocket } from '../services/websocket';
import { cargoUnitsForResource } from '../utils/coordinates';
import { soundEngine } from '../utils/soundEngine';

function deepClone(v) {
  return JSON.parse(JSON.stringify(v));
}

export function useCommandCenter() {
  const [mode, setMode] = useState(ENV.USE_MOCK_DEFAULT ? 'mock' : 'live');
  const [apiBaseUrl, setApiBaseUrl] = useState(ENV.API_BASE_URL);
  const [wsUrl, setWsUrl] = useState(ENV.WS_URL);
  const [wsStatus, setWsStatus] = useState('closed');

  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const [depot, setDepot] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [threats, setThreats] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [plans, setPlans] = useState({});
  const [currentPlanId, setCurrentPlanId] = useState(null);
  const [previousPlanId, setPreviousPlanId] = useState(null);
  const [lastAutoResponse, setLastAutoResponse] = useState(null);
  const [history, setHistory] = useState([]);

  const [horizonHours, setHorizonHours] = useState(12);
  const [predictions, setPredictions] = useState(null);
  const [predictionsLoading, setPredictionsLoading] = useState(false);

  const [selectedSectorId, setSelectedSectorId] = useState('S04');
  const [utcNow, setUtcNow] = useState(() => new Date());

  const mockStateRef = useRef(null);
  const toastTimerRef = useRef(null);
  const socketRef = useRef(null);
  const api = useMemo(() => createApiClient(apiBaseUrl), [apiBaseUrl]);

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ message, tone, id: Date.now() });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4200);
  }, []);

  // Live UTC clock
  useEffect(() => {
    const id = window.setInterval(() => setUtcNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Sync UI state from mock ref
  const commitMockState = useCallback((s) => {
    mockStateRef.current = s;
    setDepot(deepClone(s.depot));
    setSectors(deepClone(s.sectors));
    setVehicles(deepClone(s.vehicles));
    setRoutes(deepClone(s.routes));
    setThreats(deepClone(s.threats));
    setAlerts(deepClone(s.alerts));
    setPlans(deepClone(s.plans));
    setCurrentPlanId(s.currentPlanId);
    setHistory(deepClone(s.history));
  }, []);

  const addMockHistory = (s, event_type, summary, plan_id = null, actor = 'commander', details = {}) => {
    s.history.unshift({
      id: s.nextHistoryId++,
      timestamp: new Date().toISOString(),
      event_type,
      plan_id,
      actor,
      summary,
      details,
    });
  };

  // Fetch Resource Shortage Predictions (Live API or deterministic client-side simulation in mock mode)
  const fetchPredictions = useCallback(
    async (horizon = horizonHours) => {
      setPredictionsLoading(true);
      try {
        if (mode === 'live') {
          const data = await api.getPredictions(horizon);
          setPredictions(data);
          return data;
        }
        // Deterministic mock mirror of backend predictor.py for offline Demo mode
        const s = mockStateRef.current;
        if (!s) return null;
        const riskRank = { imminent: 0, high: 1, moderate: 2, low: 3 };
        const preds = (s.sectors || []).map((sec) => {
          const popFactor = sec.population / 10000;
          const vulnMult = 0.85 + 0.5 * sec.vulnerability;
          const rates = {
            medical: Number(Math.max(0.5, sec.target_levels.medical * 0.045 * vulnMult * (0.7 + 0.3 * popFactor)).toFixed(2)),
            water: Number(Math.max(10, sec.target_levels.water * 0.055 * vulnMult * (0.7 + 0.3 * popFactor)).toFixed(2)),
            power: Number(Math.max(2, sec.target_levels.power * 0.05 * vulnMult * (0.7 + 0.3 * popFactor)).toFixed(2)),
          };
          const resources = {};
          let earliestCrit = null;
          let worstRes = 'medical';
          let highestRisk = 'low';
          for (const res of ['medical', 'water', 'power']) {
            const cur = sec.current_levels[res];
            const tgt = Math.max(1, sec.target_levels[res]);
            const critLine = 0.35 * tgt;
            const rate = rates[res];
            const proj = Number(Math.max(0, cur - rate * horizon).toFixed(1));
            const hDepl = Number((cur / rate).toFixed(1));
            const hCrit = cur <= critLine ? 0 : Number(((cur - critLine) / rate).toFixed(1));
            const willCross = hCrit <= horizon;
            let risk = 'low';
            if (hCrit <= 3) risk = 'imminent';
            else if (hCrit <= Math.min(8, horizon * 0.65)) risk = 'high';
            else if (hCrit <= horizon) risk = 'moderate';
            resources[res] = {
              current: cur,
              incoming_scheduled: 0,
              hourly_burn_rate: rate,
              projected_level: proj,
              critical_threshold: Number(critLine.toFixed(1)),
              hours_until_critical: hCrit,
              hours_until_depletion: hDepl,
              will_cross_critical: willCross,
              risk_level: risk,
              recommended_preemptive_amount: Math.max(0, Math.round(critLine + rate * horizon - cur)),
            };
            if (earliestCrit === null || hCrit < earliestCrit) {
              earliestCrit = hCrit;
              worstRes = res;
            }
            if (riskRank[risk] < riskRank[highestRisk]) highestRisk = risk;
          }
          return {
            sector_id: sec.id,
            sector_name: sec.name,
            current_status: sec.status,
            overall_risk: highestRisk,
            earliest_critical_resource: worstRes,
            earliest_hours_until_critical: earliestCrit,
            explanation:
              earliestCrit === 0
                ? `${sec.name} (${sec.id}) is already below critical threshold for ${worstRes}.`
                : earliestCrit <= horizon
                  ? `Predicted shortage: at ${resources[worstRes].hourly_burn_rate}/hr burn rate, ${sec.id} ${worstRes} will drop below critical in ${earliestCrit}h.`
                  : `${sec.name} (${sec.id}) remains above critical thresholds through ${horizon}h.`,
            resources,
          };
        });
        preds.sort((a, b) => riskRank[a.overall_risk] - riskRank[b.overall_risk] || a.earliest_hours_until_critical - b.earliest_hours_until_critical);
        const out = {
          horizon_hours: horizon,
          summary: {
            total_sectors: preds.length,
            sectors_at_risk_count: preds.filter((p) => p.overall_risk !== 'low').length,
            imminent_sectors: preds.filter((p) => p.overall_risk === 'imminent').map((p) => p.sector_id),
            at_risk_sectors: preds.filter((p) => p.overall_risk !== 'low').map((p) => p.sector_id),
          },
          predictions: preds,
        };
        setPredictions(out);
        return out;
      } catch (err) {
        showToast(`Forecast error: ${err.message}`, 'error');
        return null;
      } finally {
        setPredictionsLoading(false);
      }
    },
    [mode, api, horizonHours, showToast]
  );

  // Load Live Backend Data
  const loadLiveData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [secRes, resRes, vehRes, thrRes, alRes, histRes, predRes] = await Promise.all([
        api.getSectors(),
        api.getResources(),
        api.getVehicles(),
        api.getThreats(),
        api.getAlerts(),
        api.getHistory({ limit: 100 }),
        api.getPredictions(horizonHours),
      ]);
      setSectors(secRes.sectors || []);
      setDepot(resRes.depot || null);
      setRoutes(resRes.routes || []);
      setVehicles(vehRes.vehicles || []);
      setThreats(thrRes.threats || []);
      setAlerts(alRes.alerts || []);
      setHistory(histRes.history || []);
      setPredictions(predRes || null);

      // Trigger initial plan generation if none loaded
      const allocRes = await api.allocate({ trigger: 'frontend_sync' });
      if (allocRes?.plan) {
        setPlans((prev) => ({ ...prev, [allocRes.plan.id]: allocRes.plan }));
        setCurrentPlanId(allocRes.plan.id);
      }
      if (secRes.sectors?.length) {
        setSelectedSectorId((prev) =>
          secRes.sectors.some((s) => s.id === prev) ? prev : secRes.sectors[0].id
        );
      }
    } catch (err) {
      setError(
        `Live backend unreachable (${err.message}). You can retry or switch to Demo Simulation mode.`
      );
    } finally {
      setIsLoading(false);
    }
  }, [api]);

  // Initial Boot
  useEffect(() => {
    if (mode === 'mock') {
      setIsLoading(true);
      setError(null);
      const timer = window.setTimeout(() => {
        const init = createInitialDataset();
        commitMockState(init);
        setSelectedSectorId('S04');
        setIsLoading(false);
        fetchPredictions(horizonHours);
      }, 320);
      return () => window.clearTimeout(timer);
    }
    loadLiveData();
  }, [mode, commitMockState, loadLiveData]);

  // Refresh predictions when horizonHours changes
  useEffect(() => {
    if (!isLoading) {
      fetchPredictions(horizonHours);
    }
  }, [horizonHours, isLoading, fetchPredictions]);

  // WebSocket subscription in Live mode
  useEffect(() => {
    if (mode !== 'live') {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setWsStatus('closed');
      return;
    }

    const sock = new ResilientEdgeSocket({
      url: wsUrl,
      onStatusChange: (status) => setWsStatus(status),
      onEvent: (msg) => {
        const { event, data } = msg;
        if (event === 'alert' && data) {
          setAlerts((prev) => [data, ...prev.filter((a) => a.id !== data.id)]);
          showToast(`${data.title}: ${data.message}`, data.severity === 'critical' ? 'error' : 'info');
        } else if (event === 'plan_created' && data?.id) {
          setPlans((prev) => ({ ...prev, [data.id]: data }));
          setCurrentPlanId(data.id);
          showToast(`New AI plan ${data.id} awaiting approval`, 'info');
        } else if (event === 'plan_updated' && data?.id) {
          setPlans((prev) => ({ ...prev, [data.id]: data }));
          api.getHistory({ limit: 100 }).then((r) => setHistory(r.history || [])).catch(() => {});
          api.getResources().then((r) => {
            if (r.depot) setDepot(r.depot);
            if (r.routes) setRoutes(r.routes);
          }).catch(() => {});
          api.getVehicles().then((r) => setVehicles(r.vehicles || [])).catch(() => {});
        } else if (event === 'threat_updated' && data?.id) {
          setThreats((prev) => {
            const exists = prev.some((t) => t.id === data.id);
            return exists ? prev.map((t) => (t.id === data.id ? data : t)) : [...prev, data];
          });
          api.getResources().then((r) => {
            if (r.routes) setRoutes(r.routes);
          }).catch(() => {});
        } else if (event === 'delivery_updated' && data) {
          if (data.sector) {
            setSectors((prev) => prev.map((s) => (s.id === data.sector.id ? data.sector : s)));
          }
          if (data.vehicle) {
            setVehicles((prev) => prev.map((v) => (v.id === data.vehicle.id ? data.vehicle : v)));
          }
          if (data.plan_id && data.allocation) {
            setPlans((prev) => {
              const p = prev[data.plan_id];
              if (!p) return prev;
              return {
                ...prev,
                [data.plan_id]: {
                  ...p,
                  allocations: p.allocations.map((a) =>
                    a.id === data.allocation.id ? data.allocation : a
                  ),
                },
              };
            });
          }
        }
      },
    });
    socketRef.current = sock;
    sock.connect();
    return () => sock.disconnect();
  }, [mode, wsUrl, api, showToast]);

  const currentPlan = currentPlanId ? plans[currentPlanId] || null : null;
  const previousPlan = previousPlanId ? plans[previousPlanId] || null : null;

  // --- Actions ---
  const refreshAllocation = useCallback(
    async (trigger = 'manual_allocation', weights = DEFAULT_WEIGHTS) => {
      setIsBusy(true);
      setError(null);
      try {
        if (mode === 'live') {
          const res = await api.allocate({ trigger, weights });
          if (res?.plan) {
            setPreviousPlanId(currentPlanId);
            setPlans((prev) => ({ ...prev, [res.plan.id]: res.plan }));
            setCurrentPlanId(res.plan.id);
            setLastAutoResponse({
              trigger,
              newlyBlockedRoutes: routes.filter((r) => r.blocked).map((r) => r.id),
              alertsGenerated: res.alerts_generated || [],
              previousPlanId: currentPlanId,
              newPlanId: res.plan.id,
              timestamp: new Date().toISOString(),
            });
            showToast(`Plan ${res.plan.id} generated (${res.plan.allocations.length} allocations)`, 'success');
          }
          fetchPredictions(horizonHours);
          const h = await api.getHistory({ limit: 100 });
          setHistory(h.history || []);
          return res?.plan;
        }
        const s = deepClone(mockStateRef.current);
        const plan = generatePlan(s, trigger, weights);
        s.plans[plan.id] = plan;
        s.currentPlanId = plan.id;
        addMockHistory(
          s,
          'plan_generated',
          `Generated allocation plan ${plan.id} (${plan.allocations.length} items, fulfillment ${plan.metrics.overall_fulfillment_pct}%)`,
          plan.id,
          'coordinator',
          { trigger, metrics: plan.metrics }
        );
        commitMockState(s);
        showToast(`Plan ${plan.id} generated (${plan.allocations.length} allocations)`, 'success');
        return plan;
      } catch (err) {
        setError(err.message);
        showToast(err.message, 'error');
        return null;
      } finally {
        setIsBusy(false);
      }
    },
    [mode, api, commitMockState, showToast]
  );

  const approvePlan = useCallback(
    async (planId, reason = 'Approved for immediate tactical dispatch') => {
      setIsBusy(true);
      setError(null);
      try {
        if (mode === 'live') {
          const res = await api.approvePlan(planId, { actor: 'J. Carter', reason });
          if (res?.plan) {
            setPlans((prev) => ({ ...prev, [res.plan.id]: res.plan }));
            const [resData, vehData, histData] = await Promise.all([
              api.getResources(),
              api.getVehicles(),
              api.getHistory({ limit: 100 }),
            ]);
            setDepot(resData.depot);
            setRoutes(resData.routes);
            setVehicles(vehData.vehicles);
            setHistory(histData.history || []);
            soundEngine.playApproval();
            showToast(`Approved · Plan ${planId} committed to fleet`, 'success');
          }
          return { ok: true };
        }

        const s = deepClone(mockStateRef.current);
        const plan = s.plans[planId];
        if (!plan) throw new Error(`Plan ${planId} not found.`);
        if (plan.status !== 'pending_approval') {
          throw new Error(`Plan cannot be approved from status '${plan.status}'.`);
        }
        // Deduct depot stock & assign vehicle capacity
        for (const item of plan.allocations) {
          if (s.depot.available[item.resource] < item.amount) {
            throw new Error(`Insufficient ${item.resource} stock at depot for ${item.sector}.`);
          }
        }
        for (const item of plan.allocations) {
          s.depot.available[item.resource] -= item.amount;
          const veh = s.vehicles.find((v) => v.id === item.vehicle_id);
          if (veh) {
            veh.used_capacity_units += cargoUnitsForResource(item.resource, item.amount);
            veh.status = 'assigned';
            veh.assigned_sector_id = item.sector;
          }
        }
        plan.status = 'approved';
        plan.reviewed_by = 'J. Carter';
        plan.review_reason = reason;
        plan.reviewed_at = new Date().toISOString();
        s.activePlanId = plan.id;
        addMockHistory(
          s,
          'plan_approved',
          `Plan ${plan.id} approved by J. Carter: ${reason}`,
          plan.id,
          'J. Carter',
          { reason, allocations_count: plan.allocations.length }
        );
        commitMockState(s);
        soundEngine.playApproval();
        showToast(`Approved · Plan ${planId} dispatched to ${plan.allocations.length} routes`, 'success');
        return { ok: true };
      } catch (err) {
        showToast(err.message, 'error');
        return { ok: false, error: err.message };
      } finally {
        setIsBusy(false);
      }
    },
    [mode, api, commitMockState, showToast]
  );

  const rejectPlan = useCallback(
    async (planId, reason) => {
      if (!reason || !reason.trim()) {
        return { ok: false, error: 'A rejection reason is required.' };
      }
      setIsBusy(true);
      try {
        if (mode === 'live') {
          const res = await api.rejectPlan(planId, { actor: 'J. Carter', reason: reason.trim() });
          if (res?.plan) {
            setPlans((prev) => ({ ...prev, [res.plan.id]: res.plan }));
            const histData = await api.getHistory({ limit: 100 });
            setHistory(histData.history || []);
            showToast(`Rejected · Plan ${planId} logged to audit trail`, 'info');
          }
          return { ok: true };
        }
        const s = deepClone(mockStateRef.current);
        const plan = s.plans[planId];
        if (!plan || plan.status !== 'pending_approval') {
          throw new Error('Plan cannot be rejected from its current status.');
        }
        plan.status = 'rejected';
        plan.reviewed_by = 'J. Carter';
        plan.review_reason = reason.trim();
        plan.reviewed_at = new Date().toISOString();
        addMockHistory(
          s,
          'plan_rejected',
          `Plan ${plan.id} rejected by J. Carter: ${reason.trim()}`,
          plan.id,
          'J. Carter',
          { reason: reason.trim() }
        );
        commitMockState(s);
        showToast(`Rejected · Plan ${planId} recorded in audit log`, 'info');
        return { ok: true };
      } catch (err) {
        showToast(err.message, 'error');
        return { ok: false, error: err.message };
      } finally {
        setIsBusy(false);
      }
    },
    [mode, api, commitMockState, showToast]
  );

  const modifyPlan = useCallback(
    async (planId, { reason, overrides }) => {
      setIsBusy(true);
      try {
        if (mode === 'live') {
          const res = await api.modifyPlan(planId, {
            actor: 'J. Carter',
            reason,
            overrides,
          });
          if (res?.plan) {
            setPlans((prev) => ({ ...prev, [res.plan.id]: res.plan }));
            const [resData, vehData, histData] = await Promise.all([
              api.getResources(),
              api.getVehicles(),
              api.getHistory({ limit: 100 }),
            ]);
            setDepot(resData.depot);
            setRoutes(resData.routes);
            setVehicles(vehData.vehicles);
            setHistory(histData.history || []);
            showToast(`Modified · Plan ${planId} validated & approved`, 'success');
          }
          return { ok: true };
        }

        const s = deepClone(mockStateRef.current);
        const plan = s.plans[planId];
        if (!plan || plan.status !== 'pending_approval') {
          throw new Error('Plan cannot be modified from its current status.');
        }
        const depotRem = { ...s.depot.available };
        const vehRem = {};
        s.vehicles.forEach((v) => {
          vehRem[v.id] = Math.max(0, v.max_capacity_units - v.used_capacity_units);
        });

        const map = new Map();
        plan.allocations.forEach((a) => map.set(`${a.sector}:${a.resource}`, a));

        overrides.forEach((ov) => {
          const key = `${ov.sector}:${ov.resource}`;
          const sec = s.sectors.find((x) => x.id === ov.sector);
          const route = s.routes.find((r) => r.to_sector_id === ov.sector);
          const vId = ov.vehicle_id || map.get(key)?.vehicle_id || 'V01';
          const veh = s.vehicles.find((v) => v.id === vId);
          if (!sec || !route || !veh) {
            throw new Error(`Invalid sector or vehicle in override for ${ov.sector}.`);
          }
          if (map.has(key)) {
            const existing = map.get(key);
            existing.amount = Number(ov.amount);
            existing.vehicle_id = vId;
            existing.reason = `Human override by J. Carter: ${reason}. ${existing.reason}`;
          } else {
            const scores = computeCompositeScores(sec, ov.resource, s.sectors, route, veh);
            map.set(key, {
              id: `ALC-${Math.random().toString(16).slice(2, 8).toUpperCase()}`,
              sector: sec.id,
              sector_name: sec.name,
              resource: ov.resource,
              amount: Number(ov.amount),
              vehicle_id: veh.id,
              route_id: route.id,
              estimated_eta_min: route.estimated_time_min,
              reason: `Human-added override by J. Carter: ${reason}. All hard constraints checked.`,
              scores,
              constraints_satisfied: true,
              delivery_status: 'allocated',
            });
          }
        });

        const updatedItems = Array.from(map.values());
        for (const item of updatedItems) {
          const veh = s.vehicles.find((v) => v.id === item.vehicle_id);
          const route = s.routes.find((r) => r.id === item.route_id);
          const check = checkHardConstraints({
            amount: item.amount,
            resource: item.resource,
            depotAvailable: depotRem,
            vehicle: veh,
            vehicleRemainingCap: vehRem[veh.id],
            route,
          });
          if (!check.ok) {
            throw new Error(`Hard constraint failed: ${check.error}`);
          }
          depotRem[item.resource] -= item.amount;
          vehRem[veh.id] -= cargoUnitsForResource(item.resource, item.amount);
        }

        plan.allocations = updatedItems;
        plan.metrics = computePlanMetrics(s, updatedItems);
        // Commit stock & vehicle capacity
        for (const item of updatedItems) {
          s.depot.available[item.resource] -= item.amount;
          const veh = s.vehicles.find((v) => v.id === item.vehicle_id);
          if (veh) {
            veh.used_capacity_units += cargoUnitsForResource(item.resource, item.amount);
            veh.status = 'assigned';
            veh.assigned_sector_id = item.sector;
          }
        }

        plan.status = 'modified';
        plan.reviewed_by = 'J. Carter';
        plan.review_reason = reason;
        plan.reviewed_at = new Date().toISOString();
        s.activePlanId = plan.id;

        addMockHistory(
          s,
          'plan_modified',
          `Plan ${plan.id} modified & approved by J. Carter: ${reason}`,
          plan.id,
          'J. Carter',
          { reason, overrides }
        );
        commitMockState(s);
        showToast(`Modified · Plan ${planId} validated & committed`, 'success');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message };
      } finally {
        setIsBusy(false);
      }
    },
    [mode, api, commitMockState, showToast]
  );

  const updateThreat = useCallback(
    async (payload) => {
      setIsBusy(true);
      try {
        if (mode === 'live') {
          const res = await api.updateThreat(payload);
          if (res?.threat) {
            setThreats((prev) => prev.map((t) => (t.id === res.threat.id ? res.threat : t)));
          }
          if (res?.reallocated_plan) {
            setPreviousPlanId(currentPlanId);
            setPlans((prev) => ({ ...prev, [res.reallocated_plan.id]: res.reallocated_plan }));
            setCurrentPlanId(res.reallocated_plan.id);
            setLastAutoResponse({
              trigger: `Threat ${res.threat?.id || payload.threat_id} updated`,
              newlyBlockedRoutes: res.newly_blocked_routes || [],
              alertsGenerated: res.alerts_generated || [],
              previousPlanId: currentPlanId,
              newPlanId: res.reallocated_plan.id,
              timestamp: new Date().toISOString(),
            });
          }
          if (res?.alerts_generated?.length) {
            setAlerts((prev) => [...res.alerts_generated, ...prev]);
          }
          fetchPredictions(horizonHours);
          const [resData, histData] = await Promise.all([
            api.getResources(),
            api.getHistory({ limit: 100 }),
          ]);
          setRoutes(resData.routes);
          setHistory(histData.history || []);
          showToast(
            `Threat ${payload.threat_id} updated · Reallocated plan ${res.reallocated_plan?.id || ''}`,
            res.newly_blocked_routes?.length ? 'error' : 'info'
          );
          return res;
        }

        const s = deepClone(mockStateRef.current);
        const prevBlocked = new Set(s.routes.filter((r) => r.blocked).map((r) => r.id));
        const existing = s.threats.find((t) => t.id === payload.threat_id);
        if (existing) {
          if (payload.radius_km != null) existing.radius_km = payload.radius_km;
          if (payload.severity != null) existing.severity = payload.severity;
          if (payload.active != null) existing.active = payload.active;
          if (payload.center) existing.center = { ...payload.center };
        }
        recomputeRoutesAndStatuses(s);
        const newlyBlocked = s.routes.filter((r) => r.blocked && !prevBlocked.has(r.id));
        newlyBlocked.forEach((r) => {
          s.alerts.unshift({
            id: `ALT-${Math.random().toString(16).slice(2, 8).toUpperCase()}`,
            timestamp: new Date().toISOString(),
            type: 'route_blocked',
            severity: 'critical',
            title: `Route ${r.id} Blocked`,
            message: `Route ${r.id} to ${r.to_sector_id} intersected by threat(s) ${r.blocking_threat_ids.join(', ')}. Reallocation triggered.`,
            sector_id: r.to_sector_id,
            threat_id: payload.threat_id,
            route_id: r.id,
            metadata: {},
          });
        });

        const newPlan = generatePlan(s, `threat_update:${payload.threat_id}`);
        s.plans[newPlan.id] = newPlan;
        s.currentPlanId = newPlan.id;
        addMockHistory(
          s,
          'threat_updated_reallocation',
          `Threat ${payload.threat_id} updated; blocked routes: ${newlyBlocked.map((r) => r.id).join(', ') || 'none'}. Generated plan ${newPlan.id}.`,
          newPlan.id,
          'intelligence_agent',
          { threat_id: payload.threat_id, newly_blocked: newlyBlocked.map((r) => r.id) }
        );
        commitMockState(s);
        showToast(
          newlyBlocked.length
            ? `Route(s) ${newlyBlocked.map((r) => r.id).join(', ')} blocked · Plan ${newPlan.id} generated`
            : `Threat ${payload.threat_id} updated · Plan ${newPlan.id} refreshed`,
          newlyBlocked.length ? 'error' : 'info'
        );
        return { reallocated_plan: newPlan, newly_blocked_routes: newlyBlocked.map((r) => r.id) };
      } catch (err) {
        showToast(err.message, 'error');
        return null;
      } finally {
        setIsBusy(false);
      }
    },
    [mode, api, commitMockState, showToast]
  );

  const advanceDelivery = useCallback(
    async (allocationId) => {
      setIsBusy(true);
      try {
        if (mode === 'live') {
          const res = await api.advanceDelivery(allocationId, {
            actor: 'dispatcher',
            notes: 'Advanced from Tactical Command Center',
          });
          if (res?.sector) setSectors((prev) => prev.map((s) => (s.id === res.sector.id ? res.sector : s)));
          if (res?.vehicle) setVehicles((prev) => prev.map((v) => (v.id === res.vehicle.id ? res.vehicle : v)));
          if (res?.allocation) {
            setPlans((prev) => {
              const next = { ...prev };
              Object.keys(next).forEach((pid) => {
                if (next[pid].allocations.some((a) => a.id === allocationId)) {
                  next[pid] = {
                    ...next[pid],
                    allocations: next[pid].allocations.map((a) =>
                      a.id === allocationId ? res.allocation : a
                    ),
                  };
                }
              });
              return next;
            });
          }
          const h = await api.getHistory({ limit: 100 });
          setHistory(h.history || []);
          showToast(`Delivery ${allocationId} → ${res.allocation.delivery_status}`, 'success');
          return res;
        }

        const s = deepClone(mockStateRef.current);
        let foundPlan = null;
        let foundItem = null;
        Object.values(s.plans).forEach((p) => {
          const match = p.allocations.find((a) => a.id === allocationId);
          if (match) {
            foundPlan = p;
            foundItem = match;
          }
        });
        if (!foundItem) throw new Error(`Allocation ${allocationId} not found.`);
        if (foundItem.delivery_status === 'allocated') {
          foundItem.delivery_status = 'in_transit';
          const v = s.vehicles.find((x) => x.id === foundItem.vehicle_id);
          if (v) v.status = 'in_transit';
        } else if (foundItem.delivery_status === 'in_transit') {
          foundItem.delivery_status = 'delivered';
          const sec = s.sectors.find((x) => x.id === foundItem.sector);
          if (sec) {
            sec.current_levels[foundItem.resource] += foundItem.amount;
            sec.historical_received[foundItem.resource] += foundItem.amount;
          }
          const v = s.vehicles.find((x) => x.id === foundItem.vehicle_id);
          const route = s.routes.find((r) => r.id === foundItem.route_id);
          if (v && route) {
            v.remaining_range_km = Number(Math.max(0, v.remaining_range_km - route.distance_km * 2).toFixed(1));
            v.used_capacity_units = Math.max(
              0,
              v.used_capacity_units - cargoUnitsForResource(foundItem.resource, foundItem.amount)
            );
            v.status = v.remaining_range_km < 12 ? 'out_of_range' : 'idle';
          }
          recomputeRoutesAndStatuses(s);
        }
        addMockHistory(
          s,
          'delivery_status_changed',
          `Delivery ${foundItem.id} (${foundItem.sector} ${foundItem.resource}) → ${foundItem.delivery_status}`,
          foundPlan.id,
          'dispatcher',
          { allocation_id: foundItem.id, status: foundItem.delivery_status }
        );
        commitMockState(s);
        showToast(`Delivery ${foundItem.id} → ${foundItem.delivery_status.replace('_', ' ')}`, 'success');
        return foundItem;
      } catch (err) {
        showToast(err.message, 'error');
        return null;
      } finally {
        setIsBusy(false);
      }
    },
    [mode, api, commitMockState, showToast]
  );

  const dispatchAll = useCallback(
    async (planId) => {
      setIsBusy(true);
      try {
        if (mode === 'live') {
          const res = await api.dispatchAll(planId);
          if (res?.plan) {
            setPlans((prev) => ({ ...prev, [res.plan.id]: res.plan }));
            setCurrentPlanId(res.plan.id);
          }
          const vehRes = await api.getVehicles();
          setVehicles(vehRes.vehicles || []);
          soundEngine.playDispatch();
          showToast('All rescue trucks & helicopter dispatched!', 'success');
          return res?.plan;
        }
        const s = deepClone(mockStateRef.current);
        const plan = s.plans[planId];
        if (!plan) return null;
        plan.allocations.forEach((item) => {
          if (item.delivery_status === 'allocated') {
            item.delivery_status = 'in_transit';
            const v = s.vehicles.find((x) => x.id === item.vehicle_id);
            if (v) v.status = 'in_transit';
          }
        });
        addMockHistory(
          s,
          'delivery_status_changed',
          `All deliveries in ${plan.id} dispatched (in transit)`,
          plan.id,
          'dispatcher'
        );
        commitMockState(s);
        soundEngine.playDispatch();
        showToast('All rescue trucks & helicopter dispatched!', 'success');
        return plan;
      } catch (err) {
        showToast(err.message, 'error');
        return null;
      } finally {
        setIsBusy(false);
      }
    },
    [mode, api, commitMockState, showToast]
  );

  const deliverAll = useCallback(
    async (planId) => {
      setIsBusy(true);
      try {
        if (mode === 'live') {
          const res = await api.deliverAll(planId);
          if (res?.plan) {
            setPlans((prev) => ({ ...prev, [res.plan.id]: res.plan }));
            setCurrentPlanId(res.plan.id);
          }
          if (res?.sectors) setSectors(res.sectors);
          if (res?.vehicles) setVehicles(res.vehicles);
          fetchPredictions(horizonHours);
          soundEngine.playSuccess();
          showToast('Help arrived! Villages updated and vehicles refueled.', 'success');
          return res?.plan;
        }
        const s = deepClone(mockStateRef.current);
        const plan = s.plans[planId];
        if (!plan) return null;
        plan.allocations.forEach((item) => {
          if (item.delivery_status !== 'delivered') {
            item.delivery_status = 'delivered';
            const sec = s.sectors.find((x) => x.id === item.sector);
            if (sec) {
              sec.current_levels[item.resource] += item.amount;
              sec.historical_received[item.resource] += item.amount;
            }
          }
        });
        s.vehicles.forEach((v) => {
          v.status = 'available';
          v.used_capacity_units = 0;
          if (v.max_range_km) v.remaining_range_km = v.max_range_km;
        });
        recomputeRoutesAndStatuses(s);
        addMockHistory(
          s,
          'delivery_status_changed',
          `All deliveries in ${plan.id} delivered — vehicles returned & refueled`,
          plan.id,
          'dispatcher'
        );
        commitMockState(s);
        fetchPredictions(horizonHours);
        soundEngine.playSuccess();
        showToast('Help arrived! Villages updated and vehicles refueled.', 'success');
        return plan;
      } catch (err) {
        showToast(err.message, 'error');
        return null;
      } finally {
        setIsBusy(false);
      }
    },
    [mode, api, commitMockState, fetchPredictions, horizonHours, showToast]
  );

  const runSimulation = useCallback(
    async (request) => {
      try {
        if (mode === 'live') {
          return await api.simulate(request);
        }
        return simulateScenario(mockStateRef.current, request);
      } catch (err) {
        showToast(err.message, 'error');
        return null;
      }
    },
    [mode, api, showToast]
  );

  const resetSimulation = useCallback(async () => {
    setIsBusy(true);
    try {
      if (mode === 'live') {
        await api.reset();
        await loadLiveData();
        showToast('Live simulation reset to seed 42', 'info');
      } else {
        const fresh = createInitialDataset();
        commitMockState(fresh);
        setSelectedSectorId('S04');
        showToast('Demo simulation reset to initial state', 'info');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsBusy(false);
    }
  }, [mode, api, loadLiveData, commitMockState, showToast]);

  const testBackendConnection = useCallback(async (urlToTest) => {
    const client = createApiClient(urlToTest);
    return client.health();
  }, []);

  const restockDepot = useCallback(
    async ({ medical = 0, water = 0, power = 0 }) => {
      setIsBusy(true);
      try {
        if (mode === 'live') {
          const res = await api.updateResources({ medical, water, power });
          if (res?.depot) setDepot(res.depot);
          const h = await api.getHistory({ limit: 100 });
          setHistory(h.history || []);
          showToast(`Depot restocked (+${medical} med, +${water}L water, +${power} kWh)`, 'success');
          return res?.depot;
        }
        const s = deepClone(mockStateRef.current);
        s.depot.available.medical = Math.max(0, s.depot.available.medical + medical);
        s.depot.available.water = Math.max(0, s.depot.available.water + water);
        s.depot.available.power = Math.max(0, s.depot.available.power + power);
        s.depot.initial.medical = Math.max(s.depot.initial.medical, s.depot.available.medical);
        s.depot.initial.water = Math.max(s.depot.initial.water, s.depot.available.water);
        s.depot.initial.power = Math.max(s.depot.initial.power, s.depot.available.power);
        addMockHistory(
          s,
          'resources_updated',
          `Depot stock updated (+${medical} med, +${water}L water, +${power} kWh power).`,
          null,
          'operator'
        );
        commitMockState(s);
        showToast(`Depot restocked (+${medical} med, +${water}L water, +${power} kWh)`, 'success');
        return s.depot;
      } catch (err) {
        showToast(err.message, 'error');
        return null;
      } finally {
        setIsBusy(false);
      }
    },
    [mode, api, commitMockState, showToast]
  );

  return {
    mode,
    setMode,
    apiBaseUrl,
    setApiBaseUrl,
    wsUrl,
    setWsUrl,
    wsStatus,
    isLoading,
    isBusy,
    error,
    setError,
    toast,
    setToast,
    showToast,
    utcNow,

    depot,
    sectors,
    vehicles,
    routes,
    threats,
    alerts,
    plans,
    currentPlan,
    previousPlan,
    lastAutoResponse,
    history,
    horizonHours,
    setHorizonHours,
    predictions,
    predictionsLoading,
    fetchPredictions,
    selectedSectorId,
    setSelectedSectorId,

    loadLiveData,
    refreshAllocation,
    approvePlan,
    rejectPlan,
    modifyPlan,
    updateThreat,
    advanceDelivery,
    dispatchAll,
    deliverAll,
    restockDepot,
    runSimulation,
    resetSimulation,
    testBackendConnection,
  };
}
