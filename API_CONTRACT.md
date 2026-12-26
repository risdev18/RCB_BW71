# ResilientEdge AI — Backend API Contract

Base URL (local dev): `http://localhost:8000`  
WebSocket URL: `ws://localhost:8000/ws`  
Content-Type: `application/json`

---

## Error Format

All HTTP `4xx` / `5xx` errors return FastAPI's standard JSON error shape:

```json
{
  "detail": "Human-readable error message"
}
```

Common status codes:
- `200 OK`: Request succeeded.
- `400 Bad Request`: Hard constraint violated or invalid state transition (e.g. approving an already-rejected plan).
- `404 Not Found`: Unknown `plan_id`, `allocation_id`, `sector`, or `vehicle_id`.
- `422 Unprocessable Entity`: Request body failed Pydantic schema validation.

---

## Endpoints

### 1. `GET /health`
Health check.

**Response `200`:**
```json
{
  "status": "ok",
  "service": "ResilientEdge AI"
}
```

---

### 2. `GET /sectors`
Returns all 8 crisis sectors with current levels, targets, historical received amounts, coordinates, vulnerability, and status (`stable` | `elevated` | `critical`).

**Response `200`:**
```json
{
  "sectors": [
    {
      "id": "S04",
      "name": "Old Town Clinic & Shelter",
      "population": 16000,
      "coordinates": { "x": -6.0, "y": 8.0 },
      "distance_km": 10.4,
      "vulnerability": 0.91,
      "current_levels": { "medical": 5, "water": 280, "power": 30 },
      "target_levels": { "medical": 42, "water": 950, "power": 135 },
      "historical_received": { "medical": 2, "water": 80, "power": 10 },
      "status": "critical"
    }
  ]
}
```

---

### 3. `GET /resources`
Returns central depot stock and all depot-to-sector routes (including blockage and risk scores).

**Response `200`:**
```json
{
  "depot": {
    "name": "Central Relief Depot",
    "coordinates": { "x": 0.0, "y": 0.0 },
    "available": { "medical": 120, "water": 2400, "power": 450 },
    "initial": { "medical": 120, "water": 2400, "power": 450 }
  },
  "routes": [
    {
      "id": "R-S01",
      "from_id": "DEPOT",
      "to_sector_id": "S01",
      "distance_km": 11.2,
      "estimated_time_min": 14.9,
      "waypoints": [{ "x": 0.0, "y": 0.0 }, { "x": 2.0, "y": 5.0 }, { "x": 4.0, "y": 10.0 }],
      "blocked": false,
      "blocking_threat_ids": [],
      "risk_score": 0.05
    }
  ]
}
```

---

### 4. `GET /vehicles`
Returns all relief vehicles, capacities (in cargo units: 1 medical = 1 unit, 10L water = 1 unit, 1 power = 1 unit), remaining range, speed, and status (`idle` | `assigned` | `in_transit` | `out_of_range`).

**Response `200`:**
```json
{
  "vehicles": [
    {
      "id": "V01",
      "name": "Heavy Relief Rig Alpha",
      "max_capacity_units": 160,
      "used_capacity_units": 0,
      "max_range_km": 45.0,
      "remaining_range_km": 45.0,
      "speed_kmh": 42.0,
      "status": "idle",
      "assigned_sector_id": null
    }
  ]
}
```

---

### 5. `GET /threats`
Returns all active and inactive threat zones and affected route IDs.

**Response `200`:**
```json
{
  "threats": [
    {
      "id": "T01",
      "name": "Coastal Surge Zone",
      "threat_type": "flood_surge",
      "center": { "x": 11.0, "y": -1.5 },
      "radius_km": 2.5,
      "severity": 0.55,
      "active": true,
      "affected_route_ids": []
    }
  ]
}
```

---

### 6. `POST /allocate`
Generates a new explainable `AllocationPlan` in `pending_approval` status. Broadcasts `alert` (if any) and `plan_created` over WebSocket.

**Request Body (optional):**
```json
{
  "trigger": "manual_allocation",
  "weights": {
    "medical": 0.35,
    "water": 0.25,
    "power": 0.20,
    "equity": 0.12,
    "feasibility": 0.08
  }
}
```

**Response `200`:**
```json
{
  "plan": {
    "id": "PLN-1A2B3C",
    "created_at": "2026-12-26T05:30:00+00:00",
    "status": "pending_approval",
    "trigger": "manual_allocation",
    "allocations": [
      {
        "id": "ALC-9F8E7D",
        "sector": "S04",
        "sector_name": "Old Town Clinic & Shelter",
        "resource": "medical",
        "amount": 37,
        "vehicle_id": "V02",
        "route_id": "R-S04",
        "estimated_eta_min": 13.9,
        "reason": "Critical medical urgency (0.89) for Old Town Clinic & Shelter (pop. 16,000)...",
        "scores": {
          "urgency": 0.89,
          "equity": 0.50,
          "feasibility": 0.84,
          "disruption": 0.05,
          "composite": 0.80
        },
        "constraints_satisfied": true,
        "delivery_status": "allocated"
      }
    ],
    "metrics": {
      "overall_fulfillment_pct": 64.2,
      "medical_fulfillment_pct": 71.0,
      "water_fulfillment_pct": 55.4,
      "power_fulfillment_pct": 66.2,
      "equity_score": 0.78,
      "total_allocated_units": 312,
      "unmet_critical_sectors": []
    },
    "rejected_constraints_log": [],
    "conflict_resolutions": [],
    "reviewed_by": null,
    "review_reason": null,
    "reviewed_at": null
  },
  "alerts_generated": []
}
```

---

### 7. `POST /threats/update`
Updates an existing threat or creates a new one, optionally applies sector demand spikes, emits event-driven alerts, and automatically triggers reallocation. Broadcasts `alert`, `threat_updated`, and `plan_created` over WebSocket.

**Request Body:**
```json
{
  "threat_id": "T01",
  "name": "Coastal Surge Zone",
  "threat_type": "flood_surge",
  "center": { "x": 7.0, "y": 1.5 },
  "radius_km": 3.5,
  "severity": 0.92,
  "active": true,
  "sector_demand_spike": {
    "S01": { "medical": 10, "water": 100, "power": 20 }
  }
}
```

**Response `200`:**
```json
{
  "threat": { "...": "ThreatZone object" },
  "newly_blocked_routes": ["R-S02"],
  "alerts_generated": [
    {
      "id": "ALT-112233",
      "timestamp": "2026-12-26T05:31:00+00:00",
      "type": "route_blocked",
      "severity": "critical",
      "title": "Route R-S02 Blocked",
      "message": "Route R-S02 to sector S02 is now intersected by active threat(s) T01. Reallocation triggered.",
      "sector_id": "S02",
      "threat_id": "T01",
      "route_id": "R-S02",
      "metadata": {}
    }
  ],
  "reallocated_plan": { "...": "AllocationPlan object" }
}
```

---

### 8. `GET /alerts`
Returns event-driven alerts (newest first). Alert `type` values: `shortage_threshold`, `predicted_shortage`, `route_blocked`, `demand_spike`, `plan_infeasible`, `threat_escalation`.

**Response `200`:**
```json
{
  "alerts": [
    {
      "id": "ALT-112233",
      "timestamp": "2026-12-26T05:31:00+00:00",
      "type": "shortage_threshold",
      "severity": "critical",
      "title": "Critical Medical Shortage in S04",
      "message": "Old Town Clinic & Shelter (S04) crossed critical threshold for medical (5/42).",
      "sector_id": "S04",
      "threat_id": null,
      "route_id": null,
      "metadata": { "resource": "medical", "current": 5, "target": 42 }
    }
  ]
}
```

---

### 8b. `GET /predictions`
Predicts future resource shortages per sector over a configurable forecast horizon using simulated hourly burn rates and pending approved deliveries.  
Optional query param: `horizon_hours` (integer `1..72`, default `12`).

**Response `200`:**
```json
{
  "horizon_hours": 12,
  "summary": {
    "total_sectors": 8,
    "sectors_at_risk_count": 7,
    "imminent_sectors": ["S01", "S02", "S04", "S07"],
    "at_risk_sectors": ["S01", "S02", "S04", "S07", "S05", "S06", "S03"]
  },
  "predictions": [
    {
      "sector_id": "S05",
      "sector_name": "Riverbend Industrial",
      "current_status": "elevated",
      "overall_risk": "high",
      "earliest_critical_resource": "power",
      "earliest_hours_until_critical": 2.3,
      "explanation": "Predicted shortage: at 5.7/hr burn rate, S05 power will drop below critical in 2.3h (depletion in 9.6h).",
      "resources": {
        "medical": {
          "current": 20,
          "incoming_scheduled": 0,
          "hourly_burn_rate": 1.08,
          "projected_level": 7.0,
          "critical_threshold": 8.8,
          "hours_until_critical": 10.4,
          "hours_until_depletion": 18.5,
          "will_cross_critical": true,
          "risk_level": "moderate",
          "recommended_preemptive_amount": 2
        },
        "water": { "...": "same shape" },
        "power": { "...": "same shape" }
      }
    }
  ]
}
```

---

### 9. `GET /history`
Returns SQLite-persisted decision history and audit trail (newest first).  
Optional query params: `limit` (default `100`, max `500`), `plan_id`.

**Response `200`:**
```json
{
  "history": [
    {
      "id": 1,
      "timestamp": "2026-12-26T05:30:00+00:00",
      "event_type": "plan_approved",
      "plan_id": "PLN-1A2B3C",
      "actor": "commander",
      "summary": "Plan PLN-1A2B3C approved by commander: Approved for dispatch",
      "details": { "reason": "Approved for dispatch", "allocations_count": 12 }
    }
  ]
}
```

---

### 10. `POST /plans/{id}/approve`
Human approval of a `pending_approval` plan. Reserves depot stock & vehicle capacity, logs to SQLite, and broadcasts `plan_updated`.

**Request Body:**
```json
{
  "actor": "commander",
  "reason": "Prioritize Old Town Clinic immediately"
}
```

**Response `200`:** `{ "plan": { "...": "AllocationPlan (status=approved)" } }`

---

### 11. `POST /plans/{id}/reject`
Rejects a `pending_approval` plan with mandatory reason, logs to SQLite, and broadcasts `plan_updated`.

**Request Body:**
```json
{
  "actor": "commander",
  "reason": "Hold medical reserve for incoming surge"
}
```

**Response `200`:** `{ "plan": { "...": "AllocationPlan (status=rejected)" } }`

---

### 12. `POST /plans/{id}/modify`
Applies human overrides to a `pending_approval` plan, validates all hard constraints (returns `400` if any override violates stock, capacity, range, or threat-zone blockage), commits stock, sets status to `modified`, logs to SQLite, and broadcasts `plan_updated`.

**Request Body:**
```json
{
  "actor": "commander",
  "reason": "Increase S04 medical allocation",
  "overrides": [
    {
      "sector": "S04",
      "resource": "medical",
      "amount": 20,
      "vehicle_id": "V02"
    }
  ]
}
```

**Response `200`:** `{ "plan": { "...": "AllocationPlan (status=modified)" } }`

---

### 13. `POST /simulate`
Non-destructive What-If scenario simulation. Clones live state, applies hypothetical threats/stock/demand/weights, and returns before/after plans and deltas.

**Request Body:**
```json
{
  "name": "Major Flood Surge",
  "threat_updates": [
    {
      "threat_id": "T01",
      "center": { "x": 7.0, "y": 1.5 },
      "radius_km": 4.0,
      "severity": 0.95,
      "active": true
    }
  ],
  "depot_stock_delta": { "medical": -20, "water": 0, "power": 0 },
  "weights": { "medical": 0.45, "water": 0.25, "power": 0.15, "equity": 0.10, "feasibility": 0.05 }
}
```

**Response `200`:**
```json
{
  "scenario_name": "Major Flood Surge",
  "before": { "...": "Baseline AllocationPlan" },
  "after": { "...": "Scenario AllocationPlan" },
  "comparison": {
    "fulfillment_delta_pct": -6.4,
    "equity_delta": -0.05,
    "newly_blocked_routes": ["R-S02"],
    "unmet_critical_before": [],
    "unmet_critical_after": ["S02"]
  }
}
```

---

### 14. `POST /deliveries/{id}/advance`
Advances a delivery item through `allocated` -> `in_transit` -> `delivered`. Updates sector stock and vehicle range upon delivery, logs to SQLite, and broadcasts `delivery_updated`.

**Request Body (optional):**
```json
{
  "actor": "dispatcher",
  "notes": "Convoy departed Gate B"
}
```

**Response `200`:**
```json
{
  "allocation": { "...": "AllocationItem (delivery_status=in_transit|delivered)" },
  "sector": { "...": "Updated Sector" },
  "vehicle": { "...": "Updated Vehicle" }
}
```

---

### 15. `POST /reset`
Resets the in-memory simulation state to the deterministic initial seed (`42`).

**Response `200`:**
```json
{
  "status": "reset",
  "seed": 42
}
```

---

## WebSocket Protocol (`WS /ws`)

Every message pushed by the server uses this envelope:

```json
{
  "event": "<event_name>",
  "timestamp": "2026-12-26T05:30:00+00:00",
  "data": {}
}
```

### Server-to-Client Events
| `event` | Trigger | `data` payload |
|---|---|---|
| `connected` | Initial WS handshake | `{ "message": "Connected to ResilientEdge AI live stream" }` |
| `pong` | Client sends `"ping"` text | `{}` |
| `alert` | Crisis Intelligence Agent emits alert | `Alert` object |
| `plan_created` | `POST /allocate` or `POST /threats/update` | `AllocationPlan` object |
| `plan_updated` | `approve`, `reject`, or `modify` | `AllocationPlan` object |
| `threat_updated` | `POST /threats/update` | `ThreatZone` object |
| `delivery_updated` | `POST /deliveries/{id}/advance` | `{ "plan_id": "...", "allocation": ..., "sector": ..., "vehicle": ... }` |
