"""Crisis Intelligence Agent: event-driven alert generation on meaningful state changes."""

from __future__ import annotations

import uuid
from typing import Optional

from engine import SimulationEngine
from models import (
    Alert,
    AlertSeverity,
    AlertType,
    AllocationPlan,
    SectorStatus,
)
from predictor import predict_shortages


class CrisisIntelligenceAgent:
    """
    Event-driven intelligence layer.
    Emits alerts ONLY when a meaningful crisis threshold or disruption occurs:
    - Shortage threshold crossed (sector critical or low depot stock)
    - Route blocked by threat zone
    - Demand spike reported
    - Active plan becomes infeasible due to route blockage or resource depletion
    """

    def evaluate_state_change(
        self,
        engine: SimulationEngine,
        newly_blocked_routes: Optional[list[str]] = None,
        demand_spikes: Optional[list[str]] = None,
        active_plan: Optional[AllocationPlan] = None,
    ) -> list[Alert]:
        new_alerts: list[Alert] = []
        newly_blocked_routes = newly_blocked_routes or []
        demand_spikes = demand_spikes or []

        # 1. Route blocked alerts
        for route_id in newly_blocked_routes:
            route = engine.routes.get(route_id)
            if not route:
                continue
            alert = Alert(
                id=f"ALT-{uuid.uuid4().hex[:6].upper()}",
                type=AlertType.ROUTE_BLOCKED,
                severity=AlertSeverity.CRITICAL,
                title=f"Route {route_id} Blocked",
                message=(
                    f"Route {route_id} to sector {route.to_sector_id} is now intersected by "
                    f"active threat(s) {', '.join(route.blocking_threat_ids)}. Reallocation triggered."
                ),
                sector_id=route.to_sector_id,
                route_id=route_id,
                threat_id=route.blocking_threat_ids[0] if route.blocking_threat_ids else None,
            )
            new_alerts.append(alert)

        # 2. Demand spike alerts
        for sec_id in demand_spikes:
            sec = engine.sectors.get(sec_id)
            if not sec:
                continue
            alert = Alert(
                id=f"ALT-{uuid.uuid4().hex[:6].upper()}",
                type=AlertType.DEMAND_SPIKE,
                severity=AlertSeverity.WARNING,
                title=f"Demand Spike in {sec.id}",
                message=f"Target resource demand increased in {sec.name} ({sec.id}).",
                sector_id=sec.id,
            )
            new_alerts.append(alert)

        # 3. Critical shortage threshold alerts (avoid duplicate identical unacknowledged alerts)
        existing_shortage_sectors = {
            a.sector_id for a in engine.alerts if a.type == AlertType.SHORTAGE_THRESHOLD
        }
        for sec in engine.sectors.values():
            if sec.status == SectorStatus.CRITICAL and sec.id not in existing_shortage_sectors:
                # Identify worst resource
                worst_res = min(
                    ("medical", "water", "power"),
                    key=lambda r: getattr(sec.current_levels, r) / max(1, getattr(sec.target_levels, r)),
                )
                cur = getattr(sec.current_levels, worst_res)
                tgt = getattr(sec.target_levels, worst_res)
                alert = Alert(
                    id=f"ALT-{uuid.uuid4().hex[:6].upper()}",
                    type=AlertType.SHORTAGE_THRESHOLD,
                    severity=AlertSeverity.CRITICAL,
                    title=f"Critical {worst_res.capitalize()} Shortage in {sec.id}",
                    message=(
                        f"{sec.name} ({sec.id}) crossed critical threshold for {worst_res} "
                        f"({cur}/{tgt})."
                    ),
                    sector_id=sec.id,
                    metadata={"resource": worst_res, "current": cur, "target": tgt},
                )
                new_alerts.append(alert)

        # 4. Active plan infeasibility check
        if active_plan is not None:
            infeasible_items = [
                item
                for item in active_plan.allocations
                if engine.routes.get(item.route_id) and engine.routes[item.route_id].blocked
            ]
            if infeasible_items:
                affected = sorted({item.sector for item in infeasible_items})
                alert = Alert(
                    id=f"ALT-{uuid.uuid4().hex[:6].upper()}",
                    type=AlertType.PLAN_INFEASIBLE,
                    severity=AlertSeverity.CRITICAL,
                    title=f"Plan {active_plan.id} Became Infeasible",
                    message=(
                        f"Active plan {active_plan.id} has blocked routes affecting sector(s) "
                        f"{', '.join(affected)}. Automatic reallocation initiated."
                    ),
                    metadata={"plan_id": active_plan.id, "affected_sectors": affected},
                )
                new_alerts.append(alert)

        # 5. Predictive shortage alerts for non-critical sectors projected to cross critical within 6h
        existing_predicted_sectors = {
            a.sector_id for a in engine.alerts if a.type == AlertType.PREDICTED_SHORTAGE
        }
        forecast = predict_shortages(engine, horizon_hours=6)
        for pred in forecast["predictions"]:
            sec_id = pred["sector_id"]
            if (
                pred["current_status"] != SectorStatus.CRITICAL.value
                and pred["overall_risk"] in ("imminent", "high")
                and sec_id not in existing_predicted_sectors
            ):
                res = pred["earliest_critical_resource"]
                hrs = pred["earliest_hours_until_critical"]
                alert = Alert(
                    id=f"ALT-{uuid.uuid4().hex[:6].upper()}",
                    type=AlertType.PREDICTED_SHORTAGE,
                    severity=AlertSeverity.WARNING,
                    title=f"Predicted {res.capitalize()} Shortage in {sec_id}",
                    message=pred["explanation"],
                    sector_id=sec_id,
                    metadata={"resource": res, "hours_until_critical": hrs},
                )
                new_alerts.append(alert)

        engine.alerts.extend(new_alerts)
        return new_alerts
