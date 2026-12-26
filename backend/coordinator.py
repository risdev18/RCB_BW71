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
    UnservedVillageInfo,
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
        # Plan using each vehicle's trip capacity (vehicles return & refuel between waves)
        vehicle_remaining_cap: dict[str, int] = {
            v.id: v.max_capacity_units for v in engine.vehicles.values()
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
        allocated_map: dict[tuple[str, str], AllocationItem] = {}

        # Pass 1 (Fair-Share) + Pass 2 (Use leftover stock & vehicle capacity)
        for pass_num in (1, 2):
            for _, sector, res, deficit in candidates:
                existing_item = allocated_map.get((sector.id, res.value))
                already_got = existing_item.amount if existing_item else 0
                rem_deficit = max(0, deficit - already_got)
                if rem_deficit <= 0:
                    continue

                route = engine.routes[f"R-{sector.id}"]
                avail = depot_remaining[res.value]
                if avail <= 0:
                    if pass_num == 1:
                        rejected_log.append(
                            f"{sector.name} ({res.value}): depot stock exhausted (0 remaining)."
                        )
                    continue

                if route.blocked:
                    if pass_num == 1:
                        rejected_log.append(
                            f"{sector.name} ({res.value}): road blocked by danger zone {', '.join(route.blocking_threat_ids)}."
                        )
                    continue

                vehicle = self._select_best_vehicle(engine, route, res, rem_deficit, vehicle_remaining_cap)
                if vehicle is None:
                    if pass_num == 1:
                        rejected_log.append(
                            f"{sector.name} ({res.value}): no vehicle has enough range ({round(route.distance_km * 2, 1)} km) and space left."
                        )
                    continue

                rem_cap = vehicle_remaining_cap[vehicle.id]
                max_by_cap = rem_cap * 10 if res == ResourceType.WATER else rem_cap

                if pass_num == 1:
                    critical_peers = sum(1 for s in all_sectors if s.status == SectorStatus.CRITICAL)
                    if critical_peers > 1 and avail < deficit * 2:
                        fair_cap = max(1, int(avail * 0.36))
                        desired = min(rem_deficit, fair_cap)
                        if desired < rem_deficit:
                            conflict_resolutions.append(
                                f"Shared {res.value} fairly: gave {sector.name} {desired} first so other urgent villages also get supplies."
                            )
                    else:
                        desired = rem_deficit
                else:
                    # Pass 2: distribute remaining stock & vehicle capacity to highest-priority unmet needs
                    desired = rem_deficit

                amount = min(desired, avail, max_by_cap)
                if res == ResourceType.WATER and amount >= 10:
                    amount = (amount // 10) * 10
                if amount <= 0:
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
                    if pass_num == 1:
                        rejected_log.append(f"{sector.name} ({res.value}): {err}")
                    continue

                scores = compute_composite_scores(sector, res, all_sectors, route, vehicle, weights)
                if existing_item and existing_item.vehicle_id == vehicle.id:
                    existing_item.amount += amount
                    unmet_after = max(0, deficit - existing_item.amount)
                    existing_item.reason = self._build_explanation(
                        sector, res, existing_item.amount, unmet_after, scores, route, vehicle
                    )
                else:
                    unmet_after = max(0, deficit - (already_got + amount))
                    reason = self._build_explanation(
                        sector, res, amount, unmet_after, scores, route, vehicle
                    )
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
                    if not existing_item:
                        allocated_map[(sector.id, res.value)] = alloc_item

                depot_remaining[res.value] -= amount
                vehicle_remaining_cap[vehicle.id] -= cargo_units_for_resource(res, amount)

        metrics = self._compute_plan_metrics(engine, allocations)
        fcfs = self._compute_fcfs_comparison(engine, allocations, metrics)

        # Identify any urgent villages that received 0 items and explain why + next action
        served_sectors = {a.sector for a in allocations}
        unserved_urgent: list[UnservedVillageInfo] = []
        for sec in all_sectors:
            if sec.status in (SectorStatus.CRITICAL, SectorStatus.ELEVATED) and sec.id not in served_sectors:
                rt = engine.routes.get(f"R-{sec.id}")
                if rt and rt.blocked:
                    reason = f"Road to {sec.name} is blocked by danger zone {', '.join(rt.blocking_threat_ids)}."
                    next_act = "Clear or shrink the danger zone in What-If, or wait for road reopening."
                elif depot_remaining["medical"] + depot_remaining["water"] + depot_remaining["power"] == 0:
                    reason = "Depot supplies were used for higher-urgency villages."
                    next_act = "Restock depot or complete current deliveries to free vehicles."
                else:
                    reason = "All vehicles with enough range for this distance are full on this trip."
                    next_act = "Approve and dispatch current trucks so they can return and make a second trip."
                unserved_urgent.append(
                    UnservedVillageInfo(
                        sector_id=sec.id,
                        sector_name=sec.name,
                        reason=reason,
                        next_action=next_act,
                    )
                )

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
            unserved_urgent_villages=unserved_urgent,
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

        ai_med = sum(a.amount for a in ai_allocations if a.resource == ResourceType.MEDICAL)
        ai_wat = sum(a.amount for a in ai_allocations if a.resource == ResourceType.WATER)
        ai_pwr = sum(a.amount for a in ai_allocations if a.resource == ResourceType.POWER)

        fcfs_med = sum(v["medical"] for v in fcfs_by_sec.values())
        fcfs_wat = sum(v["water"] for v in fcfs_by_sec.values())
        fcfs_pwr = sum(v["power"] for v in fcfs_by_sec.values())

        def_med = sum(max(0, s.target_levels.medical - s.current_levels.medical) for s in engine.sectors.values())
        def_wat = sum(max(0, s.target_levels.water - s.current_levels.water) for s in engine.sectors.values())
        def_pwr = sum(max(0, s.target_levels.power - s.current_levels.power) for s in engine.sectors.values())

        def pct(a: int, d: int) -> float:
            return 100.0 if d <= 0 else round(min(100.0, (a / d) * 100.0), 1)

        fcfs_pct = round((pct(fcfs_med, def_med) + pct(fcfs_wat, def_wat) + pct(fcfs_pwr, def_pwr)) / 3.0, 1)

        return FcfsComparison(
            ai_people_reached=ai_people,
            fcfs_people_reached=fcfs_people,
            ai_critical_needs_met=ai_crit,
            fcfs_critical_needs_met=fcfs_crit,
            ai_med_kits=ai_med,
            fcfs_med_kits=fcfs_med,
            ai_water_l=ai_wat,
            fcfs_water_l=fcfs_wat,
            ai_power_kwh=ai_pwr,
            fcfs_power_kwh=fcfs_pwr,
            ai_unmet_med=max(0, def_med - ai_med),
            fcfs_unmet_med=max(0, def_med - fcfs_med),
            ai_unmet_water=max(0, def_wat - ai_wat),
            fcfs_unmet_water=max(0, def_wat - fcfs_wat),
            ai_unmet_power=max(0, def_pwr - ai_pwr),
            fcfs_unmet_power=max(0, def_pwr - fcfs_pwr),
            ai_fulfillment_pct=ai_metrics.overall_fulfillment_pct,
            fcfs_fulfillment_pct=fcfs_pct,
        )
