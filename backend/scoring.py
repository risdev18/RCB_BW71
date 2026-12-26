"""Scoring Modules (Triage, Equity, Logistics, Disruption) and Hard Constraint Checker."""

from __future__ import annotations

from typing import Optional

from config import SCORING_WEIGHTS
from engine import cargo_units_for_resource
from models import (
    AllocationScores,
    DepotStock,
    ResourceType,
    Route,
    Sector,
    Vehicle,
)


def check_hard_constraints(
    amount: int,
    resource: ResourceType,
    depot_available: dict[str, int],
    vehicle: Vehicle,
    vehicle_remaining_cap: int,
    route: Route,
) -> tuple[bool, Optional[str]]:
    """
    Validate all 4 hard constraints. Never override these:
    1. Never allocate more stock than available
    2. Never exceed vehicle capacity
    3. Never assign a route that intersects an active threat zone
    4. Never dispatch a vehicle if remaining range is insufficient (round-trip)
    """
    if amount <= 0:
        return False, "Allocation amount must be positive."

    avail = depot_available.get(resource.value, 0)
    if amount > avail:
        return False, (
            f"Stock constraint violated: requested {amount} {resource.value}, "
            f"only {avail} available at depot."
        )

    needed_units = cargo_units_for_resource(resource, amount)
    if needed_units > vehicle_remaining_cap:
        return False, (
            f"Vehicle capacity constraint violated: {vehicle.id} has {vehicle_remaining_cap} "
            f"cargo units left, needs {needed_units}."
        )

    if route.blocked:
        return False, (
            f"Threat-zone constraint violated: route {route.id} to {route.to_sector_id} "
            f"intersects active threat(s) {route.blocking_threat_ids}."
        )

    round_trip_km = round(route.distance_km * 2.0, 2)
    if vehicle.remaining_range_km < round_trip_km:
        return False, (
            f"Vehicle range constraint violated: {vehicle.id} has {vehicle.remaining_range_km} km "
            f"remaining, round trip to {route.to_sector_id} requires {round_trip_km} km."
        )

    return True, None


def compute_triage_urgency(sector: Sector, resource: ResourceType) -> float:
    """
    Triage Module: urgency from unmet need ratio, population weight,
    vulnerability, and simulated hours until critical depletion.
    """
    current = getattr(sector.current_levels, resource.value)
    target = max(1, getattr(sector.target_levels, resource.value))
    deficit_ratio = max(0.0, min(1.0, (target - current) / target))

    # Deterministic hourly burn rate & forecast urgency (hours until critical < 35%)
    pop_factor = sector.population / 10000.0
    vuln_mult = 0.85 + (0.5 * sector.vulnerability)
    rate_mult = 0.045 if resource == ResourceType.MEDICAL else 0.055 if resource == ResourceType.WATER else 0.050
    min_rate = 0.5 if resource == ResourceType.MEDICAL else 10.0 if resource == ResourceType.WATER else 2.0
    burn_rate = max(min_rate, (target * rate_mult) * vuln_mult * (0.7 + 0.3 * pop_factor))
    critical_line = 0.35 * target
    hours_to_crit = 0.0 if current <= critical_line else (current - critical_line) / burn_rate
    forecast_urgency = max(0.0, min(1.0, 1.0 - (hours_to_crit / 12.0)))

    pop_norm = min(1.0, sector.population / 20000.0)
    urgency = (
        0.45 * deficit_ratio
        + 0.25 * forecast_urgency
        + 0.20 * sector.vulnerability
        + 0.10 * pop_norm
    )
    return round(min(1.0, max(0.0, urgency)), 2)


def compute_equity_gap(sector: Sector, resource: ResourceType, all_sectors: list[Sector]) -> float:
    """Equity Module: measures how underserved a sector is relative to peers."""
    def received_ratio(sec: Sector) -> float:
        rec = getattr(sec.historical_received, resource.value)
        tgt = max(1, getattr(sec.target_levels, resource.value))
        return min(1.0, rec / tgt)

    ratios = [received_ratio(s) for s in all_sectors]
    avg_ratio = sum(ratios) / max(1, len(ratios))
    sec_ratio = received_ratio(sector)
    # Positive gap means sector received less than average; also factor vulnerability
    raw_gap = max(0.0, avg_ratio - sec_ratio) + (1.0 - sec_ratio) * 0.35
    return round(min(1.0, max(0.0, raw_gap)), 2)


def compute_logistics_feasibility(route: Route, vehicle: Vehicle) -> float:
    """Logistics Module: delivery time & range margin feasibility (1.0 = best)."""
    if route.blocked:
        return 0.0
    round_trip_km = route.distance_km * 2.0
    if vehicle.remaining_range_km < round_trip_km:
        return 0.0
    range_margin = min(1.0, (vehicle.remaining_range_km - round_trip_km) / max(1.0, vehicle.max_range_km))
    time_factor = max(0.0, 1.0 - (route.estimated_time_min / 60.0))
    return round(min(1.0, 0.55 * time_factor + 0.45 * range_margin + 0.25), 2)


def compute_disruption_score(route: Route) -> float:
    """Disruption Module: route risk from nearby threats (0.0 = safe, 1.0 = blocked)."""
    if route.blocked:
        return 1.0
    return round(min(1.0, max(0.0, route.risk_score)), 2)


def compute_composite_scores(
    sector: Sector,
    resource: ResourceType,
    all_sectors: list[Sector],
    route: Route,
    vehicle: Vehicle,
    weights: Optional[dict[str, float]] = None,
) -> AllocationScores:
    """Combine Triage, Equity, Logistics, and Disruption into normalized scores."""
    w = weights or SCORING_WEIGHTS
    urgency = compute_triage_urgency(sector, resource)
    equity = compute_equity_gap(sector, resource, all_sectors)
    feasibility = compute_logistics_feasibility(route, vehicle)
    disruption = compute_disruption_score(route)

    # Resource-specific weight + equity + feasibility, penalized lightly by disruption
    res_weight = w.get(resource.value, 0.25)
    eq_weight = w.get("equity", 0.12)
    feas_weight = w.get("feasibility", 0.08)
    total_w = max(0.01, res_weight + eq_weight + feas_weight)

    composite = (
        (res_weight * urgency)
        + (eq_weight * equity)
        + (feas_weight * feasibility)
    ) / total_w
    composite = composite * (1.0 - 0.15 * disruption)

    return AllocationScores(
        urgency=urgency,
        equity=equity,
        feasibility=feasibility,
        disruption=disruption,
        composite=round(min(1.0, max(0.0, composite)), 2),
    )
