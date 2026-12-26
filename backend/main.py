"""FastAPI application entry point for ResilientEdge AI."""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
import uuid

from fastapi import Body, FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from config import get_cors_origins
from coordinator import CentralDecisionCoordinator
from database import AuditDatabase
from engine import SimulationEngine, cargo_units_for_resource
from intelligence import CrisisIntelligenceAgent
from models import (
    AllocateRequest,
    AllocationItem,
    AllocationPlan,
    AuditEntry,
    DeliveryAdvanceRequest,
    PlanDecisionRequest,
    PlanModifyRequest,
    PlanStatus,
    SimulateRequest,
    ThreatUpdateRequest,
)
from scoring import check_hard_constraints, compute_composite_scores
from predictor import predict_shortages
from websocket_manager import WebSocketManager

app = FastAPI(
    title="ResilientEdge AI",
    description="Simulation-first Autonomous Crisis Intelligence & Response System",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = SimulationEngine()
intelligence = CrisisIntelligenceAgent()
coordinator = CentralDecisionCoordinator()
audit_db = AuditDatabase()
ws_manager = WebSocketManager()


@app.get("/health")
def health_check() -> dict:
    return {"status": "ok", "service": "ResilientEdge AI"}


@app.get("/sectors")
def get_sectors() -> dict:
    return {"sectors": [s.model_dump() for s in engine.sectors.values()]}


@app.get("/resources")
def get_resources() -> dict:
    return {
        "depot": engine.depot.model_dump(),
        "routes": [r.model_dump() for r in engine.routes.values()],
    }


@app.get("/vehicles")
def get_vehicles() -> dict:
    return {"vehicles": [v.model_dump() for v in engine.vehicles.values()]}


@app.get("/threats")
def get_threats() -> dict:
    return {"threats": [t.model_dump() for t in engine.threats.values()]}


@app.get("/alerts")
def get_alerts() -> dict:
    return {"alerts": [a.model_dump() for a in reversed(engine.alerts)]}


@app.get("/predictions")
def get_predictions(
    horizon_hours: int = Query(default=12, ge=1, le=72),
) -> dict:
    """Predict future resource shortages per sector using simulated demand/burn trends."""
    return predict_shortages(engine, horizon_hours=horizon_hours)


@app.get("/history")
def get_history(
    limit: int = Query(default=100, ge=1, le=500),
    plan_id: Optional[str] = Query(default=None),
) -> dict:
    entries = audit_db.list_entries(limit=limit, plan_id=plan_id)
    return {"history": [e.model_dump() for e in entries]}


@app.post("/allocate")
async def create_allocation_plan(req: Optional[AllocateRequest] = Body(default=None)) -> dict:
    req = req or AllocateRequest()
    new_alerts = intelligence.evaluate_state_change(engine)
    plan = coordinator.generate_plan(engine, trigger=req.trigger, weights=req.weights)
    engine.plans[plan.id] = plan

    audit_db.record(
        AuditEntry(
            event_type="plan_generated",
            plan_id=plan.id,
            actor="coordinator",
            summary=f"Generated allocation plan {plan.id} ({len(plan.allocations)} items, fulfillment {plan.metrics.overall_fulfillment_pct}%)",
            details={"trigger": req.trigger, "metrics": plan.metrics.model_dump()},
        )
    )

    for alert in new_alerts:
        await ws_manager.broadcast("alert", alert.model_dump())
    await ws_manager.broadcast("plan_created", plan.model_dump())

    return {
        "plan": plan.model_dump(),
        "alerts_generated": [a.model_dump() for a in new_alerts],
    }


@app.post("/threats/update")
async def update_threats(req: ThreatUpdateRequest) -> dict:
    update_info = engine.apply_threat_update(req)
    active_plan = engine.plans.get(engine.active_plan_id) if engine.active_plan_id else None

    new_alerts = intelligence.evaluate_state_change(
        engine,
        newly_blocked_routes=update_info["newly_blocked_routes"],
        demand_spikes=update_info["demand_spikes"],
        active_plan=active_plan,
    )

    if active_plan and any(a.type.value == "plan_infeasible" for a in new_alerts):
        active_plan.status = PlanStatus.SUPERSEDED

    # Dynamic threat update automatically triggers reallocation
    new_plan = coordinator.generate_plan(
        engine,
        trigger=f"threat_update:{update_info['threat'].id}",
    )
    engine.plans[new_plan.id] = new_plan

    audit_db.record(
        AuditEntry(
            event_type="threat_updated_reallocation",
            plan_id=new_plan.id,
            actor="intelligence_agent",
            summary=(
                f"Threat {update_info['threat'].id} updated; blocked routes: "
                f"{update_info['newly_blocked_routes']}. New plan {new_plan.id} generated."
            ),
            details={
                "threat": update_info["threat"].model_dump(),
                "newly_blocked_routes": update_info["newly_blocked_routes"],
                "alerts_count": len(new_alerts),
            },
        )
    )

    for alert in new_alerts:
        await ws_manager.broadcast("alert", alert.model_dump())
    await ws_manager.broadcast("threat_updated", update_info["threat"].model_dump())
    await ws_manager.broadcast("plan_created", new_plan.model_dump())

    return {
        "threat": update_info["threat"].model_dump(),
        "newly_blocked_routes": update_info["newly_blocked_routes"],
        "alerts_generated": [a.model_dump() for a in new_alerts],
        "reallocated_plan": new_plan.model_dump(),
    }


@app.post("/plans/{plan_id}/approve")
async def approve_plan(plan_id: str, req: PlanDecisionRequest) -> dict:
    plan = engine.plans.get(plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail=f"Plan '{plan_id}' not found.")
    if plan.status != PlanStatus.PENDING_APPROVAL:
        raise HTTPException(
            status_code=400,
            detail=f"Plan '{plan_id}' cannot be approved from status '{plan.status.value}'.",
        )
    if len(plan.allocations) == 0:
        raise HTTPException(
            status_code=400,
            detail="Cannot approve an empty plan with 0 deliveries.",
        )

    try:
        engine.commit_approved_plan_stock(plan)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    plan.status = PlanStatus.APPROVED
    plan.reviewed_by = req.actor
    plan.review_reason = req.reason
    plan.reviewed_at = datetime.now(timezone.utc).isoformat()
    engine.active_plan_id = plan.id

    audit_db.record(
        AuditEntry(
            event_type="plan_approved",
            plan_id=plan.id,
            actor=req.actor,
            summary=f"Plan {plan.id} approved by {req.actor}: {req.reason}",
            details={"reason": req.reason, "allocations_count": len(plan.allocations)},
        )
    )
    await ws_manager.broadcast("plan_updated", plan.model_dump())
    return {"plan": plan.model_dump()}


@app.post("/plans/{plan_id}/reject")
async def reject_plan(plan_id: str, req: PlanDecisionRequest) -> dict:
    plan = engine.plans.get(plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail=f"Plan '{plan_id}' not found.")
    if plan.status != PlanStatus.PENDING_APPROVAL:
        raise HTTPException(
            status_code=400,
            detail=f"Plan '{plan_id}' cannot be rejected from status '{plan.status.value}'.",
        )

    plan.status = PlanStatus.REJECTED
    plan.reviewed_by = req.actor
    plan.review_reason = req.reason
    plan.reviewed_at = datetime.now(timezone.utc).isoformat()

    audit_db.record(
        AuditEntry(
            event_type="plan_rejected",
            plan_id=plan.id,
            actor=req.actor,
            summary=f"Plan {plan.id} rejected by {req.actor}: {req.reason}",
            details={"reason": req.reason},
        )
    )
    await ws_manager.broadcast("plan_updated", plan.model_dump())
    return {"plan": plan.model_dump()}


@app.post("/plans/{plan_id}/modify")
async def modify_plan(plan_id: str, req: PlanModifyRequest) -> dict:
    plan = engine.plans.get(plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail=f"Plan '{plan_id}' not found.")
    if plan.status != PlanStatus.PENDING_APPROVAL:
        raise HTTPException(
            status_code=400,
            detail=f"Plan '{plan_id}' cannot be modified from status '{plan.status.value}'.",
        )

    depot_remaining = {
        "medical": engine.depot.available.medical,
        "water": engine.depot.available.water,
        "power": engine.depot.available.power,
    }
    vehicle_remaining_cap = {
        v.id: max(0, v.max_capacity_units - v.used_capacity_units)
        for v in engine.vehicles.values()
    }

    # Build a mutable map of existing allocations keyed by (sector, resource)
    alloc_map: dict[tuple[str, str], AllocationItem] = {
        (a.sector, a.resource.value): a for a in plan.allocations
    }

    # Apply overrides
    for ov in req.overrides:
        if ov.sector not in engine.sectors:
            raise HTTPException(status_code=404, detail=f"Sector '{ov.sector}' not found.")
        key = (ov.sector, ov.resource.value)
        if key in alloc_map:
            alloc_map[key].amount = ov.amount
            if ov.vehicle_id:
                if ov.vehicle_id not in engine.vehicles:
                    raise HTTPException(status_code=404, detail=f"Vehicle '{ov.vehicle_id}' not found.")
                alloc_map[key].vehicle_id = ov.vehicle_id
            alloc_map[key].reason = (
                f"Human override by {req.actor}: {req.reason}. " + alloc_map[key].reason
            )
        else:
            sec = engine.sectors[ov.sector]
            route = engine.routes[f"R-{sec.id}"]
            v_id = ov.vehicle_id or "V01"
            if v_id not in engine.vehicles:
                raise HTTPException(status_code=404, detail=f"Vehicle '{v_id}' not found.")
            veh = engine.vehicles[v_id]
            scores = compute_composite_scores(
                sec, ov.resource, list(engine.sectors.values()), route, veh
            )
            alloc_map[key] = AllocationItem(
                id=f"ALC-{uuid.uuid4().hex[:6].upper()}",
                sector=sec.id,
                sector_name=sec.name,
                resource=ov.resource,
                amount=ov.amount,
                vehicle_id=veh.id,
                route_id=route.id,
                estimated_eta_min=route.estimated_time_min,
                reason=f"Human-added override by {req.actor}: {req.reason}. All hard constraints checked.",
                scores=scores,
            )

    # Validate ALL items in modified plan against hard constraints
    updated_items = list(alloc_map.values())
    for item in updated_items:
        veh = engine.vehicles[item.vehicle_id]
        route = engine.routes[item.route_id]
        ok, err = check_hard_constraints(
            amount=item.amount,
            resource=item.resource,
            depot_available=depot_remaining,
            vehicle=veh,
            vehicle_remaining_cap=vehicle_remaining_cap[veh.id],
            route=route,
        )
        if not ok:
            raise HTTPException(status_code=400, detail=f"Modified plan violates hard constraint: {err}")
        depot_remaining[item.resource.value] -= item.amount
        vehicle_remaining_cap[veh.id] -= cargo_units_for_resource(item.resource, item.amount)

    plan.allocations = updated_items
    plan.metrics = coordinator._compute_plan_metrics(engine, updated_items)
    engine.commit_approved_plan_stock(plan)

    plan.status = PlanStatus.MODIFIED
    plan.reviewed_by = req.actor
    plan.review_reason = req.reason
    plan.reviewed_at = datetime.now(timezone.utc).isoformat()
    engine.active_plan_id = plan.id

    audit_db.record(
        AuditEntry(
            event_type="plan_modified",
            plan_id=plan.id,
            actor=req.actor,
            summary=f"Plan {plan.id} modified & approved by {req.actor}: {req.reason}",
            details={
                "reason": req.reason,
                "overrides": [o.model_dump() for o in req.overrides],
            },
        )
    )
    await ws_manager.broadcast("plan_updated", plan.model_dump())
    return {"plan": plan.model_dump()}


@app.post("/simulate")
def simulate_what_if(req: SimulateRequest) -> dict:
    """Run a non-destructive What-If scenario simulation with before/after comparison."""
    # If depot stock was exhausted or no vehicles are available (e.g. mid-delivery),
    # simulate from a fresh reset baseline so What-If always shows meaningful Before vs After numbers.
    stock_exhausted = (
        engine.depot.available.medical + engine.depot.available.water + engine.depot.available.power
    ) == 0
    any_vehicle_available = any(
        v.status.value == "available" for v in engine.vehicles.values()
    )
    if stock_exhausted or not any_vehicle_available:
        base_engine = SimulationEngine(seed=engine.seed)
    else:
        base_engine = engine.clone()

    baseline_plan = coordinator.generate_plan(base_engine, trigger="simulation_baseline")
    if not baseline_plan.allocations:
        base_engine = SimulationEngine(seed=engine.seed)
        baseline_plan = coordinator.generate_plan(base_engine, trigger="simulation_baseline")
    sim_engine = base_engine.clone()
    if req.depot_stock_delta:
        sim_engine.depot.available.medical = max(
            0, sim_engine.depot.available.medical + req.depot_stock_delta.medical
        )
        sim_engine.depot.available.water = max(
            0, sim_engine.depot.available.water + req.depot_stock_delta.water
        )
        sim_engine.depot.available.power = max(
            0, sim_engine.depot.available.power + req.depot_stock_delta.power
        )

    if req.sector_demand_override:
        for sec_id, levels in req.sector_demand_override.items():
            if sec_id in sim_engine.sectors:
                sim_engine.sectors[sec_id].target_levels = levels

    blocked_in_sim: list[str] = []
    for t_upd in req.threat_updates:
        res = sim_engine.apply_threat_update(t_upd)
        blocked_in_sim.extend(res["newly_blocked_routes"])

    sim_engine.recompute_routes_and_statuses()
    after_plan = coordinator.generate_plan(
        sim_engine, trigger=f"what_if:{req.name}", weights=req.weights
    )

    comparison = {
        "fulfillment_delta_pct": round(
            after_plan.metrics.overall_fulfillment_pct - baseline_plan.metrics.overall_fulfillment_pct,
            2,
        ),
        "equity_delta": round(
            after_plan.metrics.equity_score - baseline_plan.metrics.equity_score, 2
        ),
        "newly_blocked_routes": sorted(set(blocked_in_sim)),
        "unmet_critical_before": baseline_plan.metrics.unmet_critical_sectors,
        "unmet_critical_after": after_plan.metrics.unmet_critical_sectors,
    }

    return {
        "scenario_name": req.name,
        "using_remaining_stock_only": engine.active_plan_id is not None,
        "before": baseline_plan.model_dump(),
        "after": after_plan.model_dump(),
        "comparison": comparison,
    }


@app.post("/plans/{plan_id}/dispatch_all")
async def dispatch_all_deliveries(plan_id: str) -> dict:
    """Dispatch all allocated items in an approved/modified plan in one click."""
    plan = engine.plans.get(plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail=f"Plan '{plan_id}' not found.")
    if plan.status not in (PlanStatus.APPROVED, PlanStatus.MODIFIED):
        raise HTTPException(status_code=400, detail="Approve the plan first before dispatching.")

    updated = 0
    for item in plan.allocations:
        if item.delivery_status.value == "allocated":
            try:
                engine.advance_delivery(item.id)
                updated += 1
            except ValueError:
                pass

    audit_db.record(
        AuditEntry(
            event_type="delivery_status_changed",
            plan_id=plan.id,
            actor="commander",
            summary=f"Dispatched {updated} deliveries — trucks are now on the way",
            details={"dispatched_count": updated},
        )
    )
    await ws_manager.broadcast("plan_updated", plan.model_dump())
    return {"plan": plan.model_dump(), "dispatched_count": updated}


@app.post("/plans/{plan_id}/deliver_all")
async def mark_all_delivered(plan_id: str) -> dict:
    """Complete all in-transit deliveries in an approved/modified plan (trucks arrive & refuel)."""
    plan = engine.plans.get(plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail=f"Plan '{plan_id}' not found.")
    if plan.status not in (PlanStatus.APPROVED, PlanStatus.MODIFIED):
        raise HTTPException(status_code=400, detail="Approve the plan first.")

    delivered = 0
    for item in plan.allocations:
        if item.delivery_status.value == "allocated":
            try:
                engine.advance_delivery(item.id)
            except ValueError:
                continue
        if item.delivery_status.value == "in_transit":
            try:
                engine.advance_delivery(item.id)
                delivered += 1
            except ValueError:
                pass

    audit_db.record(
        AuditEntry(
            event_type="delivery_status_changed",
            plan_id=plan.id,
            actor="commander",
            summary=f"Completed {delivered} deliveries — help arrived at villages",
            details={"delivered_count": delivered},
        )
    )
    await ws_manager.broadcast("plan_updated", plan.model_dump())
    return {
        "plan": plan.model_dump(),
        "sectors": [s.model_dump() for s in engine.sectors.values()],
        "vehicles": [v.model_dump() for v in engine.vehicles.values()],
        "delivered_count": delivered,
    }


@app.post("/deliveries/{allocation_id}/advance")
async def advance_delivery(
    allocation_id: str,
    req: Optional[DeliveryAdvanceRequest] = Body(default=None),
) -> dict:
    req = req or DeliveryAdvanceRequest()
    try:
        plan, item = engine.advance_delivery(allocation_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    audit_db.record(
        AuditEntry(
            event_type="delivery_status_changed",
            plan_id=plan.id,
            actor=req.actor,
            summary=f"Delivery {item.id} ({item.sector} {item.resource.value}) -> {item.delivery_status.value}",
            details={
                "allocation_id": item.id,
                "status": item.delivery_status.value,
                "notes": req.notes,
            },
        )
    )
    await ws_manager.broadcast(
        "delivery_updated",
        {
            "plan_id": plan.id,
            "allocation": item.model_dump(),
            "sector": engine.sectors[item.sector].model_dump(),
            "vehicle": engine.vehicles[item.vehicle_id].model_dump(),
        },
    )
    return {
        "allocation": item.model_dump(),
        "sector": engine.sectors[item.sector].model_dump(),
        "vehicle": engine.vehicles[item.vehicle_id].model_dump(),
    }


@app.post("/resources/update")
def update_depot_resources(delta: dict[str, int]) -> dict:
    """Add or adjust available depot stock for medical, water, or power."""
    med_delta = int(delta.get("medical", 0))
    water_delta = int(delta.get("water", 0))
    power_delta = int(delta.get("power", 0))
    engine.depot.available.medical = max(0, engine.depot.available.medical + med_delta)
    engine.depot.available.water = max(0, engine.depot.available.water + water_delta)
    engine.depot.available.power = max(0, engine.depot.available.power + power_delta)
    engine.depot.initial.medical = max(engine.depot.initial.medical, engine.depot.available.medical)
    engine.depot.initial.water = max(engine.depot.initial.water, engine.depot.available.water)
    engine.depot.initial.power = max(engine.depot.initial.power, engine.depot.available.power)
    audit_db.record(
        AuditEntry(
            event_type="resources_updated",
            actor="operator",
            summary=f"Depot stock updated (+{med_delta} med, +{water_delta}L water, +{power_delta} kWh power).",
        )
    )
    return {"depot": engine.depot.model_dump()}


@app.post("/reset")
def reset_simulation() -> dict:
    """Reset in-memory simulation state to deterministic initial dataset."""
    engine.reset()
    audit_db.record(
        AuditEntry(
            event_type="simulation_reset",
            actor="operator",
            summary="Simulation state reset to deterministic initial seed.",
        )
    )
    return {"status": "reset", "seed": engine.seed}


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    await ws_manager.connect(websocket)
    try:
        await websocket.send_json(
            {
                "event": "connected",
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "data": {"message": "Connected to ResilientEdge AI live stream"},
            }
        )
        while True:
            # Keep connection alive; echo ping/pong if client sends text
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_json({"event": "pong", "data": {}})
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)


FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if (FRONTEND_DIST / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")


@app.get("/", include_in_schema=False)
def serve_frontend() -> FileResponse:
    index_file = FRONTEND_DIST / "index.html"
    if not index_file.is_file():
        raise HTTPException(status_code=404, detail="Frontend build not found. Run 'npm run build' in frontend/.")
    return FileResponse(str(index_file))
