"""Resource Shortage Predictor: projects future sector shortages from simulated demand trends."""

from __future__ import annotations

from typing import Optional

from engine import SimulationEngine
from models import (
    DeliveryStatus,
    PlanStatus,
    ResourceType,
    Sector,
    ShortageRiskLevel,
)


def compute_hourly_burn_rates(sector: Sector) -> dict[str, float]:
    """
    Deterministic hourly consumption rate per resource based on population,
    target demand, and vulnerability.
    """
    pop_factor = sector.population / 10000.0
    vuln_mult = 0.85 + (0.5 * sector.vulnerability)
    return {
        "medical": round(max(0.5, (sector.target_levels.medical * 0.045) * vuln_mult * (0.7 + 0.3 * pop_factor)), 2),
        "water": round(max(10.0, (sector.target_levels.water * 0.055) * vuln_mult * (0.7 + 0.3 * pop_factor)), 2),
        "power": round(max(2.0, (sector.target_levels.power * 0.050) * vuln_mult * (0.7 + 0.3 * pop_factor)), 2),
    }


def _pending_deliveries_by_sector(engine: SimulationEngine) -> dict[str, dict[str, int]]:
    """Sum approved/modified allocations that are still allocated or in_transit."""
    pending: dict[str, dict[str, int]] = {}
    if not engine.active_plan_id:
        return pending
    plan = engine.plans.get(engine.active_plan_id)
    if not plan or plan.status not in (PlanStatus.APPROVED, PlanStatus.MODIFIED):
        return pending
    for item in plan.allocations:
        if item.delivery_status in (DeliveryStatus.ALLOCATED, DeliveryStatus.IN_TRANSIT):
            pending.setdefault(item.sector, {"medical": 0, "water": 0, "power": 0})
            pending[item.sector][item.resource.value] += item.amount
    return pending


def _risk_from_hours(hours_until_critical: Optional[float], horizon_hours: int) -> ShortageRiskLevel:
    if hours_until_critical is None:
        return ShortageRiskLevel.LOW
    if hours_until_critical <= 3.0:
        return ShortageRiskLevel.IMMINENT
    if hours_until_critical <= min(8.0, horizon_hours * 0.65):
        return ShortageRiskLevel.HIGH
    if hours_until_critical <= horizon_hours:
        return ShortageRiskLevel.MODERATE
    return ShortageRiskLevel.LOW


def predict_shortages(engine: SimulationEngine, horizon_hours: int = 12) -> dict:
    """
    Project resource levels over `horizon_hours` for all sectors and identify
    which sectors will cross the critical threshold (<35% of target) or deplete.
    """
    pending_map = _pending_deliveries_by_sector(engine)
    sector_predictions: list[dict] = []

    risk_rank = {
        ShortageRiskLevel.IMMINENT.value: 0,
        ShortageRiskLevel.HIGH.value: 1,
        ShortageRiskLevel.MODERATE.value: 2,
        ShortageRiskLevel.LOW.value: 3,
    }

    for sector in engine.sectors.values():
        burn_rates = compute_hourly_burn_rates(sector)
        pending = pending_map.get(sector.id, {"medical": 0, "water": 0, "power": 0})

        resource_forecasts: dict[str, dict] = {}
        earliest_critical: Optional[float] = None
        worst_resource: Optional[str] = None
        highest_risk = ShortageRiskLevel.LOW

        for res in (ResourceType.MEDICAL.value, ResourceType.WATER.value, ResourceType.POWER.value):
            cur = float(getattr(sector.current_levels, res))
            incoming = float(pending.get(res, 0))
            effective_cur = cur + incoming
            tgt = float(max(1, getattr(sector.target_levels, res)))
            critical_line = 0.35 * tgt
            rate = burn_rates[res]

            projected = round(max(0.0, effective_cur - rate * horizon_hours), 1)
            hours_to_depletion = round(effective_cur / rate, 1) if rate > 0 else 999.0

            if effective_cur <= critical_line:
                hours_to_critical = 0.0
            else:
                hours_to_critical = round((effective_cur - critical_line) / rate, 1) if rate > 0 else 999.0

            will_cross_critical = hours_to_critical <= horizon_hours
            risk = _risk_from_hours(hours_to_critical if will_cross_critical or hours_to_critical <= horizon_hours * 1.5 else None, horizon_hours)

            needed_to_stay_safe = max(
                0, int(round((critical_line + rate * horizon_hours) - effective_cur))
            )

            resource_forecasts[res] = {
                "current": int(cur),
                "incoming_scheduled": int(incoming),
                "hourly_burn_rate": rate,
                "projected_level": projected,
                "critical_threshold": round(critical_line, 1),
                "hours_until_critical": hours_to_critical,
                "hours_until_depletion": hours_to_depletion,
                "will_cross_critical": will_cross_critical,
                "risk_level": risk.value,
                "recommended_preemptive_amount": needed_to_stay_safe,
            }

            if earliest_critical is None or hours_to_critical < earliest_critical:
                earliest_critical = hours_to_critical
                worst_resource = res
            if risk_rank[risk.value] < risk_rank[highest_risk.value]:
                highest_risk = risk

        worst_fc = resource_forecasts[worst_resource] if worst_resource else {}
        if earliest_critical == 0.0:
            explanation = (
                f"{sector.name} ({sector.id}) is already below critical threshold for {worst_resource} "
                f"and will deplete in {worst_fc.get('hours_until_depletion')}h at {worst_fc.get('hourly_burn_rate')}/hr."
            )
        elif earliest_critical is not None and earliest_critical <= horizon_hours:
            explanation = (
                f"Predicted shortage: at {worst_fc.get('hourly_burn_rate')}/hr burn rate, "
                f"{sector.id} {worst_resource} will drop below critical in {earliest_critical}h "
                f"(depletion in {worst_fc.get('hours_until_depletion')}h)."
            )
        else:
            explanation = (
                f"{sector.name} ({sector.id}) remains above critical thresholds through the "
                f"{horizon_hours}h forecast window (earliest critical in {earliest_critical}h)."
            )

        sector_predictions.append(
            {
                "sector_id": sector.id,
                "sector_name": sector.name,
                "current_status": sector.status.value,
                "overall_risk": highest_risk.value,
                "earliest_critical_resource": worst_resource,
                "earliest_hours_until_critical": earliest_critical,
                "explanation": explanation,
                "resources": resource_forecasts,
            }
        )

    sector_predictions.sort(
        key=lambda p: (risk_rank[p["overall_risk"]], p["earliest_hours_until_critical"] or 999.0, p["sector_id"])
    )

    imminent_sectors = [p["sector_id"] for p in sector_predictions if p["overall_risk"] == ShortageRiskLevel.IMMINENT.value]
    at_risk_sectors = [
        p["sector_id"]
        for p in sector_predictions
        if p["overall_risk"] in (ShortageRiskLevel.IMMINENT.value, ShortageRiskLevel.HIGH.value, ShortageRiskLevel.MODERATE.value)
    ]

    return {
        "horizon_hours": horizon_hours,
        "summary": {
            "total_sectors": len(sector_predictions),
            "sectors_at_risk_count": len(at_risk_sectors),
            "imminent_sectors": imminent_sectors,
            "at_risk_sectors": at_risk_sectors,
        },
        "predictions": sector_predictions,
    }
