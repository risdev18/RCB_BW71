// Faithful client-side simulation engine matching RCB_BW71/backend/
// (dataset.py, scoring.py, coordinator.py, engine.py, and API_CONTRACT.md).
// Used when VITE_USE_MOCK=true or when operating in Demo Simulation mode.

import { cargoUnitsForResource } from '../utils/coordinates';

export const DEFAULT_WEIGHTS = {
  medical: 0.35,
  water: 0.25,
  power: 0.2,
  equity: 0.12,
  feasibility: 0.08,
};

function uid(prefix) {
  return `${prefix}-${Math.random().toString(16).slice(2, 8).toUpperCase()}`;
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// Point-to-segment distance in km
function pointToSegmentDist(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function routeMinDistToPoint(route, point) {
  const pts = route.waypoints || [];
  let minD = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    minD = Math.min(minD, pointToSegmentDist(point, pts[i], pts[i + 1]));
  }
  return minD;
}

export function createInitialDataset() {
  const depot = {
    name: 'Central Relief Depot',
    coordinates: { x: 0.0, y: 0.0 },
    available: { medical: 120, water: 2400, power: 450 },
    initial: { medical: 120, water: 2400, power: 450 },
  };

  const sectors = [
    {
      id: 'S01',
      name: 'Northgate Medical District',
      population: 14500,
      coordinates: { x: 4.0, y: 10.0 },
      distance_km: 11.2,
      vulnerability: 0.72,
      current_levels: { medical: 12, water: 420, power: 65 },
      target_levels: { medical: 40, water: 900, power: 140 },
      historical_received: { medical: 10, water: 200, power: 40 },
      status: 'critical',
    },
    {
      id: 'S02',
      name: 'Harborview Lowlands',
      population: 18200,
      coordinates: { x: 14.0, y: 3.0 },
      distance_km: 14.8,
      vulnerability: 0.85,
      current_levels: { medical: 18, water: 210, power: 40 },
      target_levels: { medical: 45, water: 1100, power: 160 },
      historical_received: { medical: 4, water: 100, power: 15 },
      status: 'critical',
    },
    {
      id: 'S03',
      name: 'Eastbridge Residential',
      population: 9800,
      coordinates: { x: 12.0, y: -6.0 },
      distance_km: 13.5,
      vulnerability: 0.45,
      current_levels: { medical: 22, water: 500, power: 85 },
      target_levels: { medical: 30, water: 650, power: 110 },
      historical_received: { medical: 18, water: 400, power: 80 },
      status: 'elevated',
    },
    {
      id: 'S04',
      name: 'Old Town Clinic & Shelter',
      population: 16000,
      coordinates: { x: -6.0, y: 8.0 },
      distance_km: 10.4,
      vulnerability: 0.91,
      current_levels: { medical: 5, water: 280, power: 30 },
      target_levels: { medical: 42, water: 950, power: 135 },
      historical_received: { medical: 2, water: 80, power: 10 },
      status: 'critical',
    },
    {
      id: 'S05',
      name: 'Riverbend Industrial',
      population: 7200,
      coordinates: { x: -15.0, y: -4.0 },
      distance_km: 15.6,
      vulnerability: 0.38,
      current_levels: { medical: 20, water: 410, power: 55 },
      target_levels: { medical: 25, water: 500, power: 120 },
      historical_received: { medical: 15, water: 350, power: 60 },
      status: 'elevated',
    },
    {
      id: 'S06',
      name: 'Southcrest Highlands',
      population: 11400,
      coordinates: { x: -3.0, y: -14.0 },
      distance_km: 14.4,
      vulnerability: 0.62,
      current_levels: { medical: 14, water: 360, power: 70 },
      target_levels: { medical: 32, water: 720, power: 125 },
      historical_received: { medical: 8, water: 220, power: 35 },
      status: 'elevated',
    },
    {
      id: 'S07',
      name: 'Westfield Transit Hub',
      population: 12800,
      coordinates: { x: -11.0, y: 11.0 },
      distance_km: 16.0,
      vulnerability: 0.68,
      current_levels: { medical: 16, water: 320, power: 45 },
      target_levels: { medical: 36, water: 800, power: 130 },
      historical_received: { medical: 6, water: 180, power: 25 },
      status: 'critical',
    },
    {
      id: 'S08',
      name: 'Greenvalley Suburb',
      population: 6500,
      coordinates: { x: 7.0, y: -11.0 },
      distance_km: 13.1,
      vulnerability: 0.3,
      current_levels: { medical: 24, water: 520, power: 95 },
      target_levels: { medical: 26, water: 550, power: 105 },
      historical_received: { medical: 20, water: 480, power: 90 },
      status: 'stable',
    },
  ];

  const vehicles = [
    {
      id: 'V01',
      name: 'Heavy Relief Rig Alpha',
      max_capacity_units: 160,
      used_capacity_units: 0,
      max_range_km: 45.0,
      remaining_range_km: 45.0,
      speed_kmh: 42.0,
      status: 'idle',
      assigned_sector_id: null,
    },
    {
      id: 'V02',
      name: 'Rapid Med-Van Bravo',
      max_capacity_units: 90,
      used_capacity_units: 0,
      max_range_km: 36.0,
      remaining_range_km: 36.0,
      speed_kmh: 60.0,
      status: 'idle',
      assigned_sector_id: null,
    },
    {
      id: 'V03',
      name: 'All-Terrain Tanker Charlie',
      max_capacity_units: 140,
      used_capacity_units: 0,
      max_range_km: 30.0,
      remaining_range_km: 30.0,
      speed_kmh: 38.0,
      status: 'idle',
      assigned_sector_id: null,
    },
    {
      id: 'V04',
      name: 'Short-Hop Utility Delta',
      max_capacity_units: 75,
      used_capacity_units: 0,
      max_range_km: 24.0,
      remaining_range_km: 24.0,
      speed_kmh: 50.0,
      status: 'idle',
      assigned_sector_id: null,
    },
  ];

  const routes = sectors.map((s) => ({
    id: `R-${s.id}`,
    from_id: 'DEPOT',
    to_sector_id: s.id,
    distance_km: s.distance_km,
    estimated_time_min: Number(((s.distance_km / 45.0) * 60.0).toFixed(1)),
    waypoints: [
      { x: 0.0, y: 0.0 },
      { x: Number((s.coordinates.x / 2).toFixed(2)), y: Number((s.coordinates.y / 2).toFixed(2)) },
      { x: s.coordinates.x, y: s.coordinates.y },
    ],
    blocked: false,
    blocking_threat_ids: [],
    risk_score: 0.1,
  }));

  const threats = [
    {
      id: 'T01',
      name: 'Coastal Surge Zone',
      threat_type: 'flood_surge',
      center: { x: 11.0, y: -1.5 },
      radius_km: 2.5,
      severity: 0.55,
      active: true,
      affected_route_ids: [],
    },
    {
      id: 'T02',
      name: 'West Ridge Landslide Risk',
      threat_type: 'landslide',
      center: { x: -12.0, y: 2.0 },
      radius_km: 2.2,
      severity: 0.45,
      active: true,
      affected_route_ids: [],
    },
    {
      id: 'T03',
      name: 'North Corridor Grid Hazard',
      threat_type: 'power_fault',
      center: { x: 1.5, y: 6.5 },
      radius_km: 1.6,
      severity: 0.62,
      active: false,
      affected_route_ids: [],
    },
  ];

  const state = { depot, sectors, vehicles, routes, threats };
  recomputeRoutesAndStatuses(state);

  const now = Date.now();
  const initialAlerts = [
    {
      id: 'ALT-8041A2',
      timestamp: new Date(now - 2 * 60 * 1000).toISOString(),
      type: 'shortage_threshold',
      severity: 'critical',
      title: 'Critical Medical Shortage in S04',
      message: 'Old Town Clinic & Shelter (S04) medical reserves dropped to 5/42 kits (12%).',
      sector_id: 'S04',
      threat_id: null,
      route_id: 'R-S04',
      metadata: { resource: 'medical', current: 5, target: 42 },
    },
    {
      id: 'ALT-6120B7',
      timestamp: new Date(now - 6 * 60 * 1000).toISOString(),
      type: 'shortage_threshold',
      severity: 'critical',
      title: 'Harborview Water Deficit Critical',
      message: 'Harborview Lowlands (S02) water availability at 210/1,100 L (19%) for 18,200 residents.',
      sector_id: 'S02',
      threat_id: null,
      route_id: 'R-S02',
      metadata: { resource: 'water', current: 210, target: 1100 },
    },
    {
      id: 'ALT-4918C4',
      timestamp: new Date(now - 11 * 60 * 1000).toISOString(),
      type: 'threat_escalation',
      severity: 'warning',
      title: 'Coastal Surge Zone Proximity',
      message: 'Active threat T01 (severity 0.55) approaching corridors R-S02 and R-S03.',
      sector_id: 'S02',
      threat_id: 'T01',
      route_id: 'R-S02',
      metadata: { severity: 0.55 },
    },
  ];

  const initialPlan = generatePlan(state, 'initial_sentinel_sync', DEFAULT_WEIGHTS);
  const initialHistory = [
    {
      id: 1,
      timestamp: new Date(now - 2 * 60 * 1000).toISOString(),
      event_type: 'plan_generated',
      plan_id: initialPlan.id,
      actor: 'coordinator',
      summary: `Generated allocation plan ${initialPlan.id} (${initialPlan.allocations.length} items, fulfillment ${initialPlan.metrics.overall_fulfillment_pct}%)`,
      details: { trigger: 'initial_sentinel_sync', metrics: initialPlan.metrics },
    },
    {
      id: 2,
      timestamp: new Date(now - 18 * 60 * 1000).toISOString(),
      event_type: 'threat_detected',
      plan_id: null,
      actor: 'intelligence_agent',
      summary: 'Active threat zones T01 (Coastal Surge) and T02 (West Ridge Landslide) registered.',
      details: { active_threats: ['T01', 'T02'] },
    },
  ];

  return {
    ...state,
    alerts: initialAlerts,
    plans: { [initialPlan.id]: initialPlan },
    currentPlanId: initialPlan.id,
    activePlanId: null,
    history: initialHistory,
    nextHistoryId: 3,
  };
}

export function recomputeRoutesAndStatuses(state) {
  const threatAffected = {};
  state.threats.forEach((t) => {
    threatAffected[t.id] = [];
  });

  state.routes.forEach((route) => {
    const blocking = [];
    let maxRisk = 0.05;

    state.threats.forEach((t) => {
      if (!t.active) return;
      const dist = routeMinDistToPoint(route, t.center);
      if (dist <= t.radius_km) {
        blocking.push(t.id);
        threatAffected[t.id].push(route.id);
        maxRisk = 1.0;
      } else if (dist <= t.radius_km * 2.2) {
        const proximity = 1 - (dist - t.radius_km) / (t.radius_km * 1.2);
        const risk = Number(Math.min(0.9, 0.15 + proximity * t.severity * 0.75).toFixed(2));
        maxRisk = Math.max(maxRisk, risk);
      }
    });

    route.blocking_threat_ids = blocking;
    route.blocked = blocking.length > 0;
    route.risk_score = route.blocked ? 1.0 : Number(maxRisk.toFixed(2));
  });

  state.threats.forEach((t) => {
    t.affected_route_ids = threatAffected[t.id] || [];
  });

  state.sectors.forEach((sec) => {
    const ratios = ['medical', 'water', 'power'].map((r) =>
      Math.min(1, sec.current_levels[r] / Math.max(1, sec.target_levels[r]))
    );
    const minRatio = Math.min(...ratios);
    const avgRatio = ratios.reduce((a, b) => a + b, 0) / 3;
    if (minRatio <= 0.3 || avgRatio <= 0.42 || (sec.vulnerability >= 0.8 && minRatio < 0.45)) {
      sec.status = 'critical';
    } else if (minRatio <= 0.6 || avgRatio <= 0.72) {
      sec.status = 'elevated';
    } else {
      sec.status = 'stable';
    }
  });
}

export function checkHardConstraints({
  amount,
  resource,
  depotAvailable,
  vehicle,
  vehicleRemainingCap,
  route,
}) {
  if (!amount || amount <= 0) {
    return { ok: false, error: 'Allocation amount must be positive.' };
  }
  const avail = depotAvailable[resource] ?? 0;
  if (amount > avail) {
    return {
      ok: false,
      error: `Stock constraint violated: requested ${amount} ${resource}, only ${avail} available at depot.`,
    };
  }
  const neededUnits = cargoUnitsForResource(resource, amount);
  if (neededUnits > vehicleRemainingCap) {
    return {
      ok: false,
      error: `Vehicle capacity violated: ${vehicle.id} has ${vehicleRemainingCap} units left, needs ${neededUnits}.`,
    };
  }
  if (route.blocked) {
    return {
      ok: false,
      error: `Threat-zone constraint violated: route ${route.id} intersects active threat(s) ${route.blocking_threat_ids.join(', ')}.`,
    };
  }
  const roundTrip = Number((route.distance_km * 2).toFixed(2));
  if (vehicle.remaining_range_km < roundTrip) {
    return {
      ok: false,
      error: `Vehicle range violated: ${vehicle.id} has ${vehicle.remaining_range_km} km left, round trip requires ${roundTrip} km.`,
    };
  }
  return { ok: true, error: null };
}

function computeUrgency(sector, resource) {
  const cur = sector.current_levels[resource];
  const tgt = Math.max(1, sector.target_levels[resource]);
  const deficitRatio = Math.max(0, Math.min(1, (tgt - cur) / tgt));
  return Number(Math.min(1, Math.max(0, 0.7 * deficitRatio + 0.3 * sector.vulnerability)).toFixed(2));
}

function computeEquity(sector, resource, allSectors) {
  const ratioOf = (s) => Math.min(1, s.historical_received[resource] / Math.max(1, s.target_levels[resource]));
  const ratios = allSectors.map(ratioOf);
  const avg = ratios.reduce((a, b) => a + b, 0) / Math.max(1, ratios.length);
  const secR = ratioOf(sector);
  return Number(Math.min(1, Math.max(0, Math.max(0, avg - secR) + (1 - secR) * 0.35)).toFixed(2));
}

function computeFeasibility(route, vehicle) {
  if (route.blocked) return 0;
  const roundTrip = route.distance_km * 2;
  if (vehicle.remaining_range_km < roundTrip) return 0;
  const rangeMargin = Math.min(1, (vehicle.remaining_range_km - roundTrip) / Math.max(1, vehicle.max_range_km));
  const timeFactor = Math.max(0, 1 - route.estimated_time_min / 60);
  return Number(Math.min(1, 0.55 * timeFactor + 0.45 * rangeMargin + 0.25).toFixed(2));
}

export function computeCompositeScores(sector, resource, allSectors, route, vehicle, weights = DEFAULT_WEIGHTS) {
  const w = weights || DEFAULT_WEIGHTS;
  const urgency = computeUrgency(sector, resource);
  const equity = computeEquity(sector, resource, allSectors);
  const feasibility = computeFeasibility(route, vehicle);
  const disruption = route.blocked ? 1.0 : Number(Math.min(1, Math.max(0, route.risk_score)).toFixed(2));

  const resW = w[resource] ?? 0.25;
  const eqW = w.equity ?? 0.12;
  const fW = w.feasibility ?? 0.08;
  const totalW = Math.max(0.01, resW + eqW + fW);
  const raw = (resW * urgency + eqW * equity + fW * feasibility) / totalW;
  const composite = Number(Math.min(1, Math.max(0, raw * (1 - 0.15 * disruption))).toFixed(2));

  return { urgency, equity, feasibility, disruption, composite };
}

function selectBestVehicle(vehicles, route, resource, vehicleRemainingCap) {
  const roundTrip = Number((route.distance_km * 2).toFixed(2));
  const eligible = vehicles.filter(
    (v) => v.status !== 'out_of_range' && v.remaining_range_km >= roundTrip && (vehicleRemainingCap[v.id] ?? 0) > 0
  );
  if (!eligible.length) return null;

  eligible.sort((a, b) => {
    if (resource === 'medical') {
      return b.speed_kmh - a.speed_kmh || vehicleRemainingCap[b.id] - vehicleRemainingCap[a.id] || a.id.localeCompare(b.id);
    }
    return vehicleRemainingCap[b.id] - vehicleRemainingCap[a.id] || b.speed_kmh - a.speed_kmh || a.id.localeCompare(b.id);
  });
  return eligible[0];
}

export function computePlanMetrics(state, allocations) {
  const totalsDeficit = { medical: 0, water: 0, power: 0 };
  const totalsAlloc = { medical: 0, water: 0, power: 0 };

  state.sectors.forEach((sec) => {
    ['medical', 'water', 'power'].forEach((res) => {
      totalsDeficit[res] += Math.max(0, sec.target_levels[res] - sec.current_levels[res]);
    });
  });

  allocations.forEach((item) => {
    totalsAlloc[item.resource] += item.amount;
  });

  const pct = (a, d) => (d <= 0 ? 100 : Number(Math.min(100, (a / d) * 100).toFixed(1)));
  const medPct = pct(totalsAlloc.medical, totalsDeficit.medical);
  const watPct = pct(totalsAlloc.water, totalsDeficit.water);
  const pwrPct = pct(totalsAlloc.power, totalsDeficit.power);
  const overallPct = Number(((medPct + watPct + pwrPct) / 3).toFixed(1));

  const allocBySec = {};
  allocations.forEach((item) => {
    if (!allocBySec[item.sector]) allocBySec[item.sector] = { medical: 0, water: 0, power: 0 };
    allocBySec[item.sector][item.resource] += item.amount;
  });

  const sectorRatios = [];
  const unmetCritical = [];
  state.sectors.forEach((sec) => {
    const sAlloc = allocBySec[sec.id] || { medical: 0, water: 0, power: 0 };
    const ratios = ['medical', 'water', 'power'].map((r) =>
      Math.min(1, (sec.current_levels[r] + sAlloc[r]) / Math.max(1, sec.target_levels[r]))
    );
    sectorRatios.push(ratios.reduce((a, b) => a + b, 0) / 3);
    if (sec.status === 'critical' && sAlloc.medical + sAlloc.water + sAlloc.power === 0) {
      unmetCritical.push(sec.id);
    }
  });

  const mean = sectorRatios.reduce((a, b) => a + b, 0) / Math.max(1, sectorRatios.length);
  const variance = sectorRatios.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, sectorRatios.length);
  const equityScore = Number(Math.max(0, Math.min(1, 1 - Math.sqrt(variance) * 2)).toFixed(2));
  const totalUnits = allocations.reduce((sum, item) => sum + cargoUnitsForResource(item.resource, item.amount), 0);

  return {
    overall_fulfillment_pct: overallPct,
    medical_fulfillment_pct: medPct,
    water_fulfillment_pct: watPct,
    power_fulfillment_pct: pwrPct,
    equity_score: equityScore,
    total_allocated_units: totalUnits,
    unmet_critical_sectors: unmetCritical,
  };
}

export function generatePlan(state, trigger = 'manual_allocation', weights = DEFAULT_WEIGHTS) {
  const depotRemaining = { ...state.depot.available };
  const vehicleRemainingCap = {};
  state.vehicles.forEach((v) => {
    vehicleRemainingCap[v.id] = Math.max(0, v.max_capacity_units - v.used_capacity_units);
  });

  const routeBySector = {};
  state.routes.forEach((r) => {
    routeBySector[r.to_sector_id] = r;
  });

  const candidates = [];
  state.sectors.forEach((sector) => {
    const route = routeBySector[sector.id];
    if (!route) return;
    ['medical', 'water', 'power'].forEach((res) => {
      const deficit = Math.max(0, sector.target_levels[res] - sector.current_levels[res]);
      if (deficit <= 0) return;
      const refV = selectBestVehicle(state.vehicles, route, res, vehicleRemainingCap) || state.vehicles[0];
      const scores = computeCompositeScores(sector, res, state.sectors, route, refV, weights);
      candidates.push({ score: scores.composite, sector, res, deficit, route });
    });
  });

  candidates.sort((a, b) => b.score - a.score || a.sector.id.localeCompare(b.sector.id) || a.res.localeCompare(b.res));

  const allocations = [];
  const rejectedLog = [];
  const conflictResolutions = [];
  const criticalPeers = state.sectors.filter((s) => s.status === 'critical').length;

  candidates.forEach(({ sector, res, deficit, route }) => {
    const avail = depotRemaining[res];
    if (avail <= 0) {
      rejectedLog.push(`${sector.id} (${res}): skipped — depot stock exhausted (0 remaining).`);
      return;
    }
    if (route.blocked) {
      rejectedLog.push(
        `${sector.id} (${res}): blocked — route ${route.id} intersects threat(s) [${route.blocking_threat_ids.join(', ')}].`
      );
      return;
    }
    const vehicle = selectBestVehicle(state.vehicles, route, res, vehicleRemainingCap);
    if (!vehicle) {
      rejectedLog.push(
        `${sector.id} (${res}): no vehicle satisfies round-trip range (${(route.distance_km * 2).toFixed(1)} km) and remaining capacity.`
      );
      return;
    }

    const remCap = vehicleRemainingCap[vehicle.id];
    const maxByCap = res === 'water' ? remCap * 10 : remCap;
    let desired = deficit;
    if (criticalPeers > 1 && avail < deficit * 2) {
      const fairCap = Math.max(1, Math.floor(avail * 0.45));
      desired = Math.min(deficit, fairCap);
      if (desired < deficit) {
        conflictResolutions.push(
          `Fair-share cap for ${res}: ${sector.id} capped at ${desired} (from ${deficit} deficit) to protect ${criticalPeers} critical sectors.`
        );
      }
    }

    let amount = Math.min(desired, avail, maxByCap);
    if (res === 'water' && amount >= 10) amount = Math.floor(amount / 10) * 10;

    const check = checkHardConstraints({
      amount,
      resource: res,
      depotAvailable: depotRemaining,
      vehicle,
      vehicleRemainingCap: remCap,
      route,
    });
    if (!check.ok) {
      rejectedLog.push(`${sector.id} (${res}): ${check.error}`);
      return;
    }

    const scores = computeCompositeScores(sector, res, state.sectors, route, vehicle, weights);
    const urgencyLabel = scores.urgency >= 0.75 ? 'Critical' : scores.urgency >= 0.5 ? 'High' : 'Moderate';
    const equityNote =
      scores.equity >= 0.35
        ? `Sector was previously underserved (equity gap ${scores.equity.toFixed(2)}).`
        : `Equity gap is moderate (${scores.equity.toFixed(2)}).`;

    allocations.push({
      id: uid('ALC'),
      sector: sector.id,
      sector_name: sector.name,
      resource: res,
      amount,
      vehicle_id: vehicle.id,
      route_id: route.id,
      estimated_eta_min: route.estimated_time_min,
      reason: `${urgencyLabel} ${res} urgency (${scores.urgency.toFixed(2)}) for ${sector.name} (pop. ${sector.population.toLocaleString()}). ${equityNote} Route ${route.id} via ${vehicle.id} remains feasible under current threats (feasibility ${scores.feasibility.toFixed(2)}, ETA ${route.estimated_time_min} min). All hard constraints satisfied.`,
      scores,
      constraints_satisfied: true,
      delivery_status: 'allocated',
    });

    depotRemaining[res] -= amount;
    vehicleRemainingCap[vehicle.id] -= cargoUnitsForResource(res, amount);
  });

  return {
    id: uid('PLN'),
    created_at: new Date().toISOString(),
    status: 'pending_approval',
    trigger,
    allocations,
    metrics: computePlanMetrics(state, allocations),
    rejected_constraints_log: rejectedLog,
    conflict_resolutions: conflictResolutions,
    reviewed_by: null,
    review_reason: null,
    reviewed_at: null,
  };
}

export function simulateScenario(liveState, request) {
  const stockExhausted =
    (liveState.depot.available.medical || 0) +
      (liveState.depot.available.water || 0) +
      (liveState.depot.available.power || 0) ===
    0;
  const anyVehicleFree = (liveState.vehicles || []).some(
    (v) => v.status === 'available' || v.status === 'idle'
  );

  let baseState = stockExhausted || !anyVehicleFree ? createInitialDataset() : liveState;
  let baseline = generatePlan(baseState, 'simulation_baseline', DEFAULT_WEIGHTS);
  if (!baseline.allocations || baseline.allocations.length === 0) {
    baseState = createInitialDataset();
    baseline = generatePlan(baseState, 'simulation_baseline', DEFAULT_WEIGHTS);
  }

  const simState = deepClone({
    depot: baseState.depot,
    sectors: baseState.sectors,
    vehicles: baseState.vehicles,
    routes: baseState.routes,
    threats: baseState.threats,
  });

  if (request.depot_stock_delta) {
    ['medical', 'water', 'power'].forEach((r) => {
      simState.depot.available[r] = Math.max(
        0,
        simState.depot.available[r] + (request.depot_stock_delta[r] || 0)
      );
    });
  }

  if (request.sector_demand_override) {
    Object.entries(request.sector_demand_override).forEach(([secId, levels]) => {
      const sec = simState.sectors.find((s) => s.id === secId);
      if (sec && levels) {
        sec.target_levels = { ...sec.target_levels, ...levels };
      }
    });
  }

  const prevBlocked = new Set(simState.routes.filter((r) => r.blocked).map((r) => r.id));

  (request.threat_updates || []).forEach((upd) => {
    const existing = simState.threats.find((t) => t.id === upd.threat_id);
    if (existing) {
      if (upd.radius_km != null) existing.radius_km = upd.radius_km;
      if (upd.severity != null) existing.severity = upd.severity;
      if (upd.active != null) existing.active = upd.active;
      if (upd.center) existing.center = { ...upd.center };
    }
  });

  recomputeRoutesAndStatuses(simState);
  const newlyBlocked = simState.routes.filter((r) => r.blocked && !prevBlocked.has(r.id)).map((r) => r.id);
  const after = generatePlan(simState, `what_if:${request.name}`, request.weights || DEFAULT_WEIGHTS);

  return {
    scenario_name: request.name || 'What-If Scenario',
    before: baseline,
    after,
    comparison: {
      fulfillment_delta_pct: Number(
        (after.metrics.overall_fulfillment_pct - baseline.metrics.overall_fulfillment_pct).toFixed(2)
      ),
      equity_delta: Number((after.metrics.equity_score - baseline.metrics.equity_score).toFixed(2)),
      newly_blocked_routes: newlyBlocked,
      unmet_critical_before: baseline.metrics.unmet_critical_sectors,
      unmet_critical_after: after.metrics.unmet_critical_sectors,
    },
  };
}
