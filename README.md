# CRISISCORE — Autonomous Crisis Resource Allocation Engine

> *"AI helps rescue teams send the right supplies to the right people at the right time — while keeping humans in control."*

**CRISISCORE** is a simulation-first **Crisis Intelligence & Resource Allocation Platform** built with **FastAPI**, **WebSockets**, **SQLite**, **React**, and **Leaflet**. It helps emergency coordinators allocate limited **medicine**, **clean water**, and **electricity** across 8 simulated villages in Raigad District, Maharashtra under strict logistics and danger-zone constraints.

---

## Problem Statement
**Autonomous Crisis Resource Allocation Engine:** An AI decision engine that optimizes medical supply, water, and power distribution across isolated survivor sectors under constrained logistics and shifting threat perimeters.

When a disaster strikes:
- Multiple villages need medicine, water, and electricity simultaneously.
- Depot stock, vehicle cargo capacity, and vehicle range are limited.
- Flood zones or landslides can suddenly block roads.
- First-come-first-served (FCFS) allocation leaves vulnerable villages behind.

---

## System Architecture

```
Crisis Simulation Engine (In-Memory State, Raigad District Seed=42)
        ↓
Crisis Intelligence Agent (Event-Driven Alerts: Blocked Roads, Spikes, Predicted Shortages)
        ↓
Scoring Modules (Triage + Forecast Urgency, Equity Gap, Logistics Feasibility, Disruption)
        ↓
Central Decision Coordinator (Hard Constraints + Fair-Share Conflict Resolution + FCFS Baseline)
        ↓
Explainable Plan + Human Approval Gate (Approve / Change / Reject) + SQLite Audit Log
        ↓
FastAPI REST + WebSocket Live Stream  <--->  React + Leaflet Frontend (4 Simple Pages)
```

---

## Scoring Formula & Hard Constraints

### Hard Constraints (Never Overridden)
1. **Depot Stock Limit:** Never allocate more medicine, water, or electricity than available.
2. **Vehicle Capacity:** Never exceed a vehicle's cargo unit capacity (`1 med = 1 unit`, `10L water = 1 unit`, `1 power = 1 unit`).
3. **Round-Trip Range:** Never dispatch a vehicle if `remaining_range_km < 2 * route.distance_km`.
4. **Danger-Zone Safety:** Never assign a route that intersects an active threat perimeter.

### Soft-Objective Priority Scoring
- **Triage & Forecast Urgency (`scoring.py`):**
  $$\text{Urgency} = 0.45 \cdot \text{DeficitRatio} + 0.25 \cdot \text{ForecastUrgency} + 0.20 \cdot \text{Vulnerability} + 0.10 \cdot \text{PopulationNorm}$$
  where `ForecastUrgency` increases as `hours_until_critical` approaches `0`.
- **Equity Gap:** Measures how underserved a village is compared to peer villages.
- **Logistics Feasibility:** Rewards shorter travel time and higher range margin.
- **Disruption Penalty:** Penalizes routes near active danger zones.

---

## Key Features
- **Tactical Raigad Map & Village Situation Intelligence:** Interactive Leaflet map with simulated village markers, danger zones, blocked routes, moving rescue vehicles, and per-village disaster descriptions.
- **Transparent Priority Ranking Matrix (0–100):** Ranks all 8 villages with explicit `Urgency (45) + Population (35) + Shortage (20)` breakdowns.
- **Explainable AI Allocation + Human Approval Gate:** Every allocation includes plain-English reasons, AI vs. First-Come-First-Served comparison, and **Approve / Change / Reject** controls.
- **Selective Dispatch & Simulated Municipal Road Jam Clearance:** Check/uncheck specific villages to dispatch, track live delivery status, and clear mid-route road jams (simulated).
- **What-If Scenario Lab & Fairness Slider:** Test road blocks, flood expansion, demand spikes, custom stock deltas, and `Save Sickest First ↔ Cover Most People` trade-offs non-destructively.
- **Live Inventory Restock & Audit Report Export:** Add depot stock (`POST /resources/update`) and export the SQLite-backed mission audit log (`JSON`).

## What Is Simulated
- **8 Villages (`S01`–`S08`):** Simulated populations, coordinates around Raigad District (`18.99° N, 73.12° E`), resource deficits, and hourly consumption rates (`seed=42`).
- **Central Depot & 4 Vehicles (`V01`–`V04`):** Simulated stock, cargo capacities, and round-trip ranges.
- **Danger Zones (`T01`–`T02`):** Simulated flood and landslide perimeters that can be expanded to test automatic re-planning.
- **Disclaimer:** CRISISCORE is a **decision-support simulation platform**—it does not control real-world emergency operations or road navigation.

---

## Setup & Run

### 1. Backend + Unified Website (Recommended)
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```
Open **http://localhost:8000/** to access both the React frontend and FastAPI backend on one URL.

### 2. Run Automated Tests
```bash
cd backend
python -m pytest -v
```

### 3. Frontend Development (Optional)
```bash
cd frontend
npm install
npm run build   # builds into frontend/dist served by FastAPI
npm run dev     # standalone Vite dev server on :5173
```
