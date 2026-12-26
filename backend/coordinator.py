"""Central Decision Coordinator: combines scores, enforces hard constraints, resolves conflicts, and explains decisions."""

from __future__ import annotations

import uuid
from typing import Optional

from engine import SimulationEngine, cargo_units_for_resource
from models import (
    AllocationItem,
    AllocationPlan,
    FcfsComparison,
    PlanMetrics,
    PlanStatus,
    ResourceType,
    Route,
    Sector,
    SectorStatus,
    Vehicle,
    VehicleStatus,
)
from scoring import check_hard_constraints, compute_composite_scores


class CentralDecisionCoordinator:
    """
    Combines Scoring Modules + Hard Constraints + Conflict Resolution
    to produce an explainable AllocationPlan awaiting human approval.
    """

    def generate_plan(
        self,
        engine: SimulationEngine,
        trigger: str = "manual_allocation",
        weights: Optional[dict[str, float]] = None,
    ) -> AllocationPlan:
        # Release any vehicles that are idle/assigned from un-dispatched plans so re-runs work cleanly
        engine.release_idle_or_superseded_vehicles()
        all_sectors = list(engine.sectors.values())

        # Working copies of remaining depot stock and vehicle capacities
        depot_remaining = {
            "medical": engine.depot.available.medical,
            "water": engine.depot.available.water,
            "power": engine.depot.available.power,
        }
        vehicle_remaining_cap: dict[str, int] = {
            v.id: max(0, v.max_capacity_units - v.used_capacity_units)
            for v in engine.vehicles.values()
        }

        rejected_log: list[str] = []
        conflict_resolutions: list[str] = []

        # Build candidate (sector, resource) pairs with deficit > 0
        candidates: list[tuple[float, Sector, ResourceType, int]] = []
        for sector in all_sectors:
            route = engine.routes.get(f"R-{sector.id}")
            if not route:
                continue
            for res in (ResourceType.MEDICAL, ResourceType.WATER, ResourceType.POWER):
                cur = getattr(sector.current_levels, res.value)
                tgt = getattr(sector.target_levels, res.value)
                deficit = max(0, tgt - cur)
                if deficit <= 0:
                    continue
                # Use best available vehicle as reference for scoring
                ref_vehicle = self._select_best_vehicle(
                    engine, route, res, deficit, vehicle_remaining_cap
                )
                if ref_vehicle is None:
                    # Still score with V01 just to log the constraint reason cleanly
                    dummy_v = next(iter(engine.vehicles.values()))
                    scores = compute_composite_scores(sector, res, all_sectors, route, dummy_v, weights)
                    candidates.append((scores.composite, sector, res, deficit))
                else:
                    scores = compute_composite_scores(sector, res, all_sectors, route, ref_vehicle, weights)
                    candidates.append((scores.composite, sector, res, deficit))

        # Sort deterministically: highest composite score first, then sector id, then resource
        candidates.sort(key=lambda x: (-x[0], x[1].id, x[2].value))

        allocations: list[AllocationItem] = []

        for _, sector, res, deficit in candidates:
            route = engine.routes[f"R-{sector.id}"]
            avail = depot_remaining[res.value]
            if avail <= 0:
                rejected_log.append(
                    f"{sector.id} ({res.value}): skipped — depot stock exhausted (0 remaining)."
                )
                continue

            if route.blocked:
                rejected_log.append(
                    f"{sector.id} ({res.value}): blocked — route {route.id} intersects threat(s) {route.blocking_threat_ids}."
                )
                continue

            vehicle = self._select_best_vehicle(engine, route, res, deficit, vehicle_remaining_cap)
            if vehicle is None:
                rejected_log.append(
                    f"{sector.id} ({res.value}): no vehicle satisfies round-trip range ({round(route.distance_km * 2, 1)} km) and remaining capacity."
                )
                continue

            # Determine max feasible amount within deficit, depot stock, and vehicle capacity
            rem_cap = vehicle_remaining_cap[vehicle.id]
            max_by_cap = rem_cap * 10 if res == ResourceType.WATER else rem_cap
            # Fair-share cap per pass so one sector doesn't drain 100% of scarce stock if others are critical
            critical_peers = sum(1 for s in all_sectors if s.status == SectorStatus.CRITICAL)
            if critical_peers > 1 and avail < deficit * 2:
                fair_cap = max(1, int(avail * 0.36))
                desired = min(deficit, fair_cap)
                if desired < deficit:
                    conflict_resolutions.append(
                        f"Shared {res.value} fairly: limited {sector.name} to {desired} so other urgent villages also get supplies."
                    )
            else:
                desired = deficit

            amount = min(desired, avail, max_by_cap)
            if res == ResourceType.WATER and amount >= 10:
                amount = (amount // 10) * 10
            if amount <= 0:
                rejected_log.append(
                    f"{sector.name} ({res.value}): skipped — remaining capacity or stock too small."
                )
                continue

            ok, err = check_hard_constraints(
                amount=amount,
                resource=res,
                depot_available=depot_remaining,
                vehicle=vehicle,
                vehicle_remaining_cap=rem_cap,
                route=route,
            )
            if not ok:
                rejected_log.append(f"{sector.id} ({res.value}): {err}")
                continue

            scores = compute_composite_scores(sector, res, all_sectors, route, vehicle, weights)
            unmet_after = max(0, deficit - amount)
            reason = self._build_explanation(sector, res, amount, unmet_after, scores, route, vehicle)

            alloc_item = AllocationItem(
                id=f"ALC-{uuid.uuid4().hex[:6].upper()}",
                sector=sector.id,
                sector_name=sector.name,
                resource=res,
                amount=amount,
                vehicle_id=vehicle.id,
                route_id=route.id,
                estimated_eta_min=route.estimated_time_min,
                reason=reason,
                scores=scores,
                constraints_satisfied=True,
            )
            allocations.append(alloc_item)

            # Deduct working stock and capacity
            depot_remaining[res.value] -= amount
            vehicle_remaining_cap[vehicle.id] -= cargo_units_for_resource(res, amount)

        metrics = self._compute_plan_metrics(engine, allocations)
        fcfs = self._compute_fcfs_comparison(engine, allocations, metrics)
        empty_diag: list[str] = []
        if len(allocations) == 0:
            empty_diag = list(rejected_log) if rejected_log else [
                "No villages currently have unmet needs or all supplies are exhausted."
            ]
            if engine.depot.available.medical + engine.depot.available.water + engine.depot.available.power == 0:
                empty_diag.append("Suggested fix: Restock depot supplies or click Reset to restore initial stock.")
            elif all(r.blocked for r in engine.routes.values()):
                empty_diag.append("Suggested fix: All roads are blocked by danger zones. Clear or shrink a danger zone.")
            else:
                empty_diag.append("Suggested fix: Complete or cancel in-transit deliveries, or click Reset.")

        plan = AllocationPlan(
            id=f"PLN-{uuid.uuid4().hex[:6].upper()}",
            status=PlanStatus.PENDING_APPROVAL,
            trigger=trigger,
            allocations=allocations,
            metrics=metrics,
            rejected_constraints_log=rejected_log,
            conflict_resolutions=conflict_resolutions,
            empty_plan_diagnostics=empty_diag,
            fcfs_comparison=fcfs,
        )
        return plan

    def _select_best_vehicle(
        self,
        engine: SimulationEngine,
        route: Route,
        resource: ResourceType,
        deficit: int,
        vehicle_remaining_cap: dict[str, int],
    ) -> Optional[Vehicle]:
        """Pick deterministic best vehicle that satisfies range & has remaining capacity."""
        round_trip_km = round(route.distance_km * 2.0, 2)
        eligible: list[Vehicle] = []
        for v in engine.vehicles.values():
            if v.status == VehicleStatus.OUT_OF_RANGE:
                continue
            if v.remaining_range_km < round_trip_km:
                continue
            if vehicle_remaining_cap.get(v.id, 0) <= 0:
                continue
            eligible.append(v)

        if not eligible:
            return None

        # Prefer fastest vehicle for medical, largest capacity for water/power, deterministic tie-break on id
        if resource == ResourceType.MEDICAL:
            eligible.sort(key=lambda v: (-v.speed_kmh, -vehicle_remaining_cap[v.id], v.id))
        else:
            eligible.sort(key=lambda v: (-vehicle_remaining_cap[v.id], -v.speed_kmh, v.id))
        return eligible[0]

    def _build_explanation(
        self,
        sector: Sector,
        resource: ResourceType,
        amount: int,
        unmet_after: int,
        scores,
        route: Route,
        vehicle: Vehicle,
    ) -> str:
        res_name = "electricity" if resource == ResourceType.POWER else resource.value
        unit = "kits" if resource == ResourceType.MEDICAL else "litres" if resource == ResourceType.WATER else "units"
        unmet_txt = (
            f"{unmet_after} {unit} still needed later."
            if unmet_after > 0
            else "Full need met."
        )
        return (
            f"{sector.name} ({sector.population:,} people) urgently needs {res_name}: "
            f"sending {amount} {unit} via {vehicle.id} (ETA {route.estimated_time_min} min). "
            f"{unmet_txt}"
        )

    def _compute_plan_metrics(
        self, engine: SimulationEngine, allocations: list[AllocationItem]
    ) -> PlanMetrics:
        if len(allocations) == 0:
            unmet_critical = [
                sec.id for sec in engine.sectors.values() if sec.status == SectorStatus.CRITICAL
            ]
            return PlanMetrics(
                overall_fulfillment_pct=0.0,
                medical_fulfillment_pct=0.0,
                water_fulfillment_pct=0.0,
                power_fulfillment_pct=0.0,
                equity_score=0.0,
                total_allocated_units=0,
                unmet_critical_sectors=unmet_critical,
            )

        totals_deficit = {"medical": 0, "water": 0, "power": 0}
        totals_alloc = {"medical": 0, "water": 0, "power": 0}

        for sec in engine.sectors.values():
            for res in ("medical", "water", "power"):
                cur = getattr(sec.current_levels, res)
                tgt = getattr(sec.target_levels, res)
                totals_deficit[res] += max(0, tgt - cur)

        for item in allocations:
            totals_alloc[item.resource.value] += item.amount

        def pct(alloc: int, deficit: int) -> float:
            if deficit <= 0:
                return 100.0
            return round(min(100.0, (alloc / deficit) * 100.0), 1)

        med_pct = pct(totals_alloc["medical"], totals_deficit["medical"])
        wat_pct = pct(totals_alloc["water"], totals_deficit["water"])
        pwr_pct = pct(totals_alloc["power"], totals_deficit["power"])
        overall_pct = round((med_pct + wat_pct + pwr_pct) / 3.0, 1)

        # Equity score based on how evenly the plan fulfills needy sectors' deficits
        alloc_by_sec: dict[str, dict[str, int]] = {}
        for item in allocations:
            alloc_by_sec.setdefault(item.sector, {"medical": 0, "water": 0, "power": 0})
            alloc_by_sec[item.sector][item.resource.value] += item.amount

        needy_ratios: list[float] = []
        unmet_critical: list[str] = []
        for sec in engine.sectors.values():
            sec_alloc = alloc_by_sec.get(sec.id, {"medical": 0, "water": 0, "power": 0})
            sec_def = sum(
                max(0, getattr(sec.target_levels, r) - getattr(sec.current_levels, r))
                for r in ("medical", "water", "power")
            )
            if sec_def > 0:
                sec_got = sum(sec_alloc.values())
                needy_ratios.append(min(1.0, sec_got / sec_def))
            if sec.status == SectorStatus.CRITICAL and sum(sec_alloc.values()) == 0:
                unmet_critical.append(sec.id)

        if not needy_ratios:
            equity_score = 1.0
        else:
            mean_r = sum(needy_ratios) / len(needy_ratios)
            variance = sum((r - mean_r) ** 2 for r in needy_ratios) / len(needy_ratios)
            equity_score = round(max(0.0, min(1.0, 1.0 - (variance ** 0.5) * 1.6)), 2)

        total_units = sum(
            cargo_units_for_resource(item.resource, item.amount) for item in allocations
        )

        return PlanMetrics(
            overall_fulfillment_pct=overall_pct,
            medical_fulfillment_pct=med_pct,
            water_fulfillment_pct=wat_pct,
            power_fulfillment_pct=pwr_pct,
            equity_score=equity_score,
            total_allocated_units=total_units,
            unmet_critical_sectors=unmet_critical,
        )

    def _compute_fcfs_comparison(
        self,
        engine: SimulationEngine,
        ai_allocations: list[AllocationItem],
        ai_metrics: PlanMetrics,
    ) -> FcfsComparison:
        """
        Simulate a deterministic First-Come-First-Served (S01 -> S08 order, no fair-share)
        baseline on the exact same depot stock, vehicles, and open routes.
        """
        depot_rem = {
            "medical": engine.depot.available.medical,
            "water": engine.depot.available.water,
            "power": engine.depot.available.power,
        }
        veh_cap = {
            v.id: max(0, v.max_capacity_units - v.used_capacity_units)
            for v in engine.vehicles.values()
        }
        fcfs_by_sec: dict[str, dict[str, int]] = {}
        for sec in sorted(engine.sectors.values(), key=lambda s: s.id):
            route = engine.routes.get(f"R-{sec.id}")
            if not route or route.blocked:
                continue
            for res in (ResourceType.MEDICAL, ResourceType.WATER, ResourceType.POWER):
                deficit = max(0, getattr(sec.target_levels, res.value) - getattr(sec.current_levels, res.value))
                avail = depot_rem[res.value]
                if deficit <= 0 or avail <= 0:
                    continue
                veh = self._select_best_vehicle(engine, route, res, deficit, veh_cap)
                if not veh:
                    continue
                rem_c = veh_cap[veh.id]
                max_c = rem_c * 10 if res == ResourceType.WATER else rem_c
                amt = min(deficit, avail, max_c)
                if res == ResourceType.WATER and amt >= 10:
                    amt = (amt // 10) * 10
                if amt <= 0:
                    continue
                depot_rem[res.value] -= amt
                veh_cap[veh.id] -= cargo_units_for_resource(res, amt)
                fcfs_by_sec.setdefault(sec.id, {"medical": 0, "water": 0, "power": 0})
                fcfs_by_sec[sec.id][res.value] += amt

        ai_by_sec: dict[str, dict[str, int]] = {}
        for a in ai_allocations:
            ai_by_sec.setdefault(a.sector, {"medical": 0, "water": 0, "power": 0})
            ai_by_sec[a.sector][a.resource.value] += a.amount

        ai_people = sum(
            sec.population for sec in engine.sectors.values() if sum(ai_by_sec.get(sec.id, {}).values()) > 0
        )
        fcfs_people = sum(
            sec.population for sec in engine.sectors.values() if sum(fcfs_by_sec.get(sec.id, {}).values()) > 0
        )
        ai_crit = sum(
            1 for sec in engine.sectors.values()
            if sec.status == SectorStatus.CRITICAL and sum(ai_by_sec.get(sec.id, {}).values()) > 0
        )
        fcfs_crit = sum(
            1 for sec in engine.sectors.values()
            if sec.status == SectorStatus.CRITICAL and sum(fcfs_by_sec.get(sec.id, {}).values()) > 0
        )

        total_def_units = sum(
            max(0, sec.target_levels.medical - sec.current_levels.medical)
            + max(0, sec.target_levels.water - sec.current_levels.water)
            + max(0, sec.target_levels.power - sec.current_levels.power)
            for sec in engine.sectors.values()
        )
        ai_got_units = sum(a.amount for a in ai_allocations)
        fcfs_got_units = sum(sum(v.values()) for v in fcfs_by_sec.values())
        fcfs_pct = round(min(100.0, (fcfs_got_units / max(1, total_def_units)) * 100.0), 1)

        return FcfsComparison(
            ai_people_reached=ai_people,
            fcfs_people_reached=fcfs_people,
            ai_critical_needs_met=ai_crit,
            fcfs_critical_needs_met=fcfs_crit,
            ai_unmet_need=max(0, total_def_units - ai_got_units),
            fcfs_unmet_need=max(0, total_def_units - fcfs_got_units),
            ai_fulfillment_pct=ai_metrics.overall_fulfillment_pct,
            fcfs_fulfillment_pct=fcfs_pct,
        )
