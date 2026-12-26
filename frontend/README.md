# ResilientEdge AI — Frontend

Tactical Command Center built with **React + Vite**, **Leaflet**, **Recharts**, and **lucide-react**, recreating the Framer design reference and prepared for full integration with the FastAPI backend (`API_CONTRACT.md`).

## Quick Start

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Data Modes (Mock vs. Live Backend)

By default, the app boots in **Demo Simulation Mode** using a faithful client-side mirror of `backend/dataset.py`, `backend/scoring.py`, and `backend/coordinator.py` so every workflow (Approve, Modify with hard-constraint checks, Reject, Threat Escalation + auto-reallocation, Delivery Dispatch, and What-If Simulation) works immediately with zero backend required.

To connect directly to the FastAPI backend:
1. Copy `.env.example` to `.env` and set:
   ```env
   VITE_USE_MOCK=false
   VITE_API_BASE_URL=http://localhost:8000
   VITE_WS_URL=ws://localhost:8000/ws
   ```
2. Or click **Command link · Demo** in the bottom-left sidebar at runtime to test `/health` and toggle between **Demo Simulation** and **Live FastAPI Backend**.

## API Contract Coverage
- `src/services/api.js` implements all 15 REST endpoints from `../API_CONTRACT.md`.
- `src/services/websocket.js` implements the auto-reconnecting `WS /ws` client (`alert`, `plan_created`, `plan_updated`, `threat_updated`, `delivery_updated`, `ping`/`pong`).

## Build
```bash
npm run build
npm run preview
```
