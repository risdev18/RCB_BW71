"""Crisis Simulation Engine: manages in-memory world state, geometry, threat intersections, and delivery lifecycle."""

from __future__ import annotations

import copy
import math
import uuid
from typing import Optional

from config import SIMULATION_SEED
from dataset import create_initial_dataset
from models import (
    Alert,
    AllocationItem,
    AllocationPlan,
    Coordinates,
    DeliveryStatus,
    DepotStock,
    PlanStatus,
    ResourceLevels,
    ResourceType,
    Route,
    Sector,
    SectorStatus,
    ThreatUpdateRequest,
    ThreatZone,
    Vehicle,
    VehicleStatus,
)


def _point_to_segment_distance(p: Coordinates, a: Coordinates, b: Coordinates) -> float:
    """Minimum Euclidean distance from point p to line segment ab."""
    dx = b.x - a.x
    dy = b.y - a.y
    if dx == 0.0 and dy == 0.0:
        return math.hypot(p.x - a.x, p.y - a.y)
    t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)
    t = max(0.0, min(1.0, t))
    proj_x = a.x + t * dx
    proj_y = a.y + t * dy
    return math.hypot(p.x - proj_x, p.y - proj_y)


def route_intersects_threat(route: Route, threat: ThreatZone) -> bool:
    """Return True if any segment of the route passes within the active threat radius."""
    if not threat.active or len(route.waypoints) < 2:
        return False
    for i in range(len(route.waypoints) - 1):
        dist = _point_to_segment_distance(
            threat.center, route.waypoints[i], route.waypoints[i + 1]
        )
        if dist <= threat.radius_km:
            return True
    return False


def cargo_units_for_resource(resource: ResourceType, amount: int) -> int:
    """Convert resource quantity to standardized vehicle cargo units."""
    if resource == ResourceType.WATER:
        return max(1, math.ceil(amount / 10.0))
    return amount


def compute_sector_status(sector: Sector) -> SectorStatus:
    """Determine sector criticality from worst resource deficit ratio."""
    ratios = []
    for res in ("medical", "water", "power"):
        cur = getattr(sector.current_levels, res)
        tgt = max(1, getattr(sector.target_levels, res))
        ratios.append(cur / tgt)
    min_ratio = min(ratios)
    if min_ratio < 0.35:
        return SectorStatus.CRITICAL
    if min_ratio < 0.70:
        return SectorStatus.ELEVATED
    return SectorStatus.STABLE


class SimulationEngine:
    """Deterministic in-memory simulation state and operations."""

    def __init__(self, seed: int = SIMULATION_SEED) -> None:
        self.seed = seed
        self.depot: DepotStock
        self.sectors: dict[str, Sector] = {}
        self.vehicles: dict[str, Vehicle] = {}
        self.routes: dict[str, Route] = {}
        self.threats: dict[str, ThreatZone] = {}
        self.plans: dict[str, AllocationPlan] = {}
        self.active_plan_id: Optional[str] = None
        self.alerts: list[Alert] = []
        self.reset()

    def reset(self) -> None:
        data = create_initial_dataset(self.seed)
        self.depot = data["depot"]
        self.sectors = {s.id: s for s in data["sectors"]}
        self.vehicles = {v.id: v for v in data["vehicles"]}
        self.routes = {r.id: r for r in data["routes"]}
        self.threats = {t.id: t for t in data["threats"]}
        self.plans = {}
        self.active_plan_id = None
        self.alerts = []
        self.recompute_routes_and_statuses()

    def clone(self) -> "SimulationEngine":
        """Create a deep copy for What-If simulation without mutating live state."""
        return copy.deepcopy(self)

    def recompute_routes_and_statuses(self) -> list[str]:
        """Re-evaluate route blockages against active threats and update sector statuses."""
        newly_blocked_routes: list[str] = []
        for threat in self.threats.values():
            threat.affected_route_ids = []

        for route in self.routes.values():
            was_blocked = route.blocked
            blocking_ids: list[str] = []
            max_risk = 0.05
            for threat in self.threats.values():
                if not threat.active:
                    continue
                if route_intersects_threat(route, threat):
                    blocking_ids.append(threat.id)
                    threat.affected_route_ids.append(route.id)
                    max_risk = max(max_risk, threat.severity)
                else:
                    # Proximity risk even if not strictly intersecting
                    min_dist = min(
                        _point_to_segment_distance(
                            threat.center, route.waypoints[i], route.waypoints[i + 1]
                        )
                        for i in range(len(route.waypoints) - 1)
                    )
                    if min_dist < threat.radius_km * 1.8:
                        max_risk = max(max_risk, round(threat.severity * 0.6, 2))
            route.blocking_threat_ids = blocking_ids
            route.blocked = len(blocking_ids) > 0
            route.risk_score = round(min(1.0, max_risk), 2)
            if route.blocked and not was_blocked:
                newly_blocked_routes.append(route.id)

        for sector in self.sectors.values():
            sector.status = compute_sector_status(sector)

        return newly_blocked_routes

    def apply_threat_update(self, req: ThreatUpdateRequest) -> dict:
        """Apply a threat update or new threat zone, plus optional demand spikes."""
        threat_id = req.threat_id or f"T{len(self.threats) + 1:02d}"
        is_new = threat_id not in self.threats

        if is_new:
            threat = ThreatZone(
                id=threat_id,
                name=req.name or f"Dynamic Threat {threat_id}",
                threat_type=req.threat_type,
                center=req.center or Coordinates(x=8.0, y=2.0),
                radius_km=req.radius_km or 4.0,
                severity=req.severity if req.severity is not None else 0.75,
                active=req.active,
            )
            self.threats[threat_id] = threat
        else:
            threat = self.threats[threat_id]
            if req.name is not None:
                threat.name = req.name
            if req.center is not None:
                threat.center = req.center
            if req.radius_km is not None:
                threat.radius_km = req.radius_km
            if req.severity is not None:
                threat.severity = req.severity
            threat.active = req.active

        demand_spikes: list[str] = []
        if req.sector_demand_spike:
            for sec_id, delta in req.sector_demand_spike.items():
                if sec_id in self.sectors:
                    sec = self.sectors[sec_id]
                    sec.target_levels.medical += delta.medical
                    sec.target_levels.water += delta.water
                    sec.target_levels.power += delta.power
                    demand_spikes.append(sec_id)

        newly_blocked = self.recompute_routes_and_statuses()
        return {
            "threat": threat,
            "is_new": is_new,
            "newly_blocked_routes": newly_blocked,
            "demand_spikes": demand_spikes,
        }

    def find_allocation_item(self, allocation_id: str) -> tuple[Optional[AllocationPlan], Optional[AllocationItem]]:
        for plan in self.plans.values():
            for item in plan.allocations:
                if item.id == allocation_id:
                    return plan, item
        return None, None

    def advance_delivery(self, allocation_id: str) -> tuple[AllocationPlan, AllocationItem]:
        """Advance delivery lifecycle: allocated -> in_transit -> delivered."""
        plan, item = self.find_allocation_item(allocation_id)
        if not plan or not item:
            raise KeyError(f"Delivery allocation '{allocation_id}' not found.")
        if plan.status not in (PlanStatus.APPROVED, PlanStatus.MODIFIED):
            raise ValueError(
                f"Cannot advance delivery for plan '{plan.id}' with status '{plan.status.value}'. Approve or modify the plan first."
            )

        vehicle = self.vehicles[item.vehicle_id]
        sector = self.sectors[item.sector]
        route = self.routes[item.route_id]

        if item.delivery_status == DeliveryStatus.ALLOCATED:
            if route.blocked:
                raise ValueError(
                    f"Cannot dispatch delivery '{item.id}': route '{route.id}' is blocked by threat {route.blocking_threat_ids}."
                )
            item.delivery_status = DeliveryStatus.IN_TRANSIT
            vehicle.status = VehicleStatus.IN_TRANSIT
            vehicle.assigned_sector_id = sector.id
        elif item.delivery_status == DeliveryStatus.IN_TRANSIT:
            item.delivery_status = DeliveryStatus.DELIVERED
            # Apply delivered resources to sector current_levels and historical_received
            if item.resource == ResourceType.MEDICAL:
                sector.current_levels.medical += item.amount
                sector.historical_received.medical += item.amount
            elif item.resource == ResourceType.WATER:
                sector.current_levels.water += item.amount
                sector.historical_received.water += item.amount
            elif item.resource == ResourceType.POWER:
                sector.current_levels.power += item.amount
                sector.historical_received.power += item.amount

            sector.status = compute_sector_status(sector)

            # Release vehicle capacity & refuel at depot if no other in-transit items on same vehicle
            other_active = any(
                a.vehicle_id == vehicle.id
                and a.id != item.id
                and a.delivery_status == DeliveryStatus.IN_TRANSIT
                for a in plan.allocations
            )
            if not other_active:
                vehicle.status = VehicleStatus.IDLE
                vehicle.assigned_sector_id = None
                # Vehicle returns to depot, unloads, and refuels for additional trips
                vehicle.remaining_range_km = vehicle.max_range_km
                vehicle.used_capacity_units = 0
        else:
            raise ValueError(f"Delivery '{allocation_id}' is already delivered.")

        return plan, item

    def release_idle_or_superseded_vehicles(self) -> None:
        """Ensure vehicles not actively in_transit have their depot capacity and fuel ready."""
        for vehicle in self.vehicles.values():
            if vehicle.status != VehicleStatus.IN_TRANSIT:
                vehicle.used_capacity_units = 0
                vehicle.remaining_range_km = vehicle.max_range_km
                if vehicle.status == VehicleStatus.ASSIGNED:
                    vehicle.status = VehicleStatus.IDLE
                    vehicle.assigned_sector_id = None

    def commit_approved_plan_stock(self, plan: AllocationPlan) -> None:
        """Reserve depot stock and vehicle capacity/range when a plan is approved or modified."""
        for v in self.vehicles.values():
            v.used_capacity_units = 0
        for item in plan.allocations:
            if item.resource == ResourceType.MEDICAL:
                if self.depot.available.medical < item.amount:
                    raise ValueError(f"Insufficient medical stock for {item.sector}")
                self.depot.available.medical -= item.amount
            elif item.resource == ResourceType.WATER:
                if self.depot.available.water < item.amount:
                    raise ValueError(f"Insufficient water stock for {item.sector}")
                self.depot.available.water -= item.amount
            elif item.resource == ResourceType.POWER:
                if self.depot.available.power < item.amount:
                    raise ValueError(f"Insufficient power stock for {item.sector}")
                self.depot.available.power -= item.amount

            vehicle = self.vehicles[item.vehicle_id]
            units = cargo_units_for_resource(item.resource, item.amount)
            vehicle.used_capacity_units = min(vehicle.max_capacity_units, vehicle.used_capacity_units + units)
            vehicle.status = VehicleStatus.ASSIGNED
            vehicle.assigned_sector_id = item.sector
